// Measures how well TrustMesh finds edited copies. Uses the same code as the live site.
//
//   npm run benchmark -- path/to/photos
//
// Half of the photos are registered. Every registered photo is edited in many ways,
// and each edited copy must match its own original. The other half is never
// registered, so any match there is a mistake.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compareHashes, computeAllHashes, computeHash } from '../lib/dhash';
import { EDITS } from './edits';

const folder = process.argv[2];
if (!folder) {
  console.error('Usage: npm run benchmark -- path/to/photos');
  process.exit(1);
}

const files = readdirSync(folder, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
  .sort();
const photos = files.map((file) => readFileSync(path.join(folder, file)));
const registered = photos.filter((_, i) => i % 2 === 0);
const unregistered = photos.filter((_, i) => i % 2 === 1);

const registry = await Promise.all(registered.map(computeHash));

// The same choice as the live site: the closest registered image that counts as a copy.
async function findMatch(image: Buffer): Promise<number | null> {
  const hashes = await computeAllHashes(image);
  let best: number | null = null;
  let bestDistance = 64;
  registry.forEach((hash, i) => {
    const { isCopy, distance } = compareHashes(hashes, hash);
    if (isCopy && distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

const edits = [];
for (const edit of EDITS) {
  let found = 0;
  let wrong = 0;
  for (const [i, photo] of registered.entries()) {
    const match = await findMatch(await edit.apply(photo));
    if (match === i) found += 1;
    else if (match !== null) wrong += 1;
  }
  edits.push({ group: edit.group, name: edit.name, found, wrong, total: registered.length });
  console.log(`${edit.name.padEnd(28)} ${found}/${registered.length} found, ${wrong} matched a wrong image`);
}

let falseMatches = 0;
for (const photo of unregistered) if ((await findMatch(photo)) !== null) falseMatches += 1;
console.log(`${'Never registered'.padEnd(28)} ${falseMatches}/${unregistered.length} matched by mistake`);

const results = {
  date: new Date().toISOString().slice(0, 10),
  registered: registered.length,
  editedCopies: registered.length * EDITS.length,
  unregistered: unregistered.length,
  falseMatches,
  edits,
};
writeFileSync(path.join(import.meta.dirname, 'results.json'), JSON.stringify(results, null, 2) + '\n');

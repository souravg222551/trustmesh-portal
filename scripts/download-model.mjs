// Runs before every build. Downloads our AI detector from Hugging Face, because the
// file is too large for Git. If that fails, the site still builds and uses only Sightengine.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const MODEL = 'Sourav000111222/trustmesh-ai-detector';
const folder = path.join(import.meta.dirname, '..', 'ai-model');
const file = path.join(folder, 'model-int8.onnx');
const { revision, sha256 } = JSON.parse(readFileSync(path.join(folder, 'model.json'), 'utf8'));

const hash = (data) => createHash('sha256').update(data).digest('hex');

try {
  if (!revision || !sha256) {
    console.log('AI model: no version is set in ai-model/model.json, so it was not downloaded.');
  } else if (existsSync(file) && hash(readFileSync(file)) === sha256) {
    console.log('AI model: already downloaded.');
  } else {
    const response = await fetch(`https://huggingface.co/${MODEL}/resolve/${revision}/model-int8.onnx`);
    if (!response.ok) throw new Error(`Hugging Face returned ${response.status}`);
    const data = Buffer.from(await response.arrayBuffer());
    if (hash(data) !== sha256) throw new Error('the file does not match its checksum');
    writeFileSync(file, data);
    console.log(`AI model: downloaded ${Math.round(data.length / 1e6)} MB.`);
  }
} catch (error) {
  console.warn(`AI model: not installed (${error.message}). The site will use only Sightengine.`);
}

import sharp from "sharp"

// A difference hash (dHash) describes an image by its pattern of light and dark:
// shrink it to 9x8 grey pixels, then compare each pixel with the one on its right.

const MATCH_THRESHOLD = 12 // up to 12 of 64 different bits counts as a copy
// Turned copies get a stricter limit, because checking 7 more hashes gives
// 7 more chances for two different images to look alike.
const TURNED_MATCH_THRESHOLD = 10

type Turn = 0 | 90 | 180 | 270

async function hashImage(image: Buffer, turn: Turn = 0, mirrored = false): Promise<string> {
  // Each step gets its own pipeline, so the order is always turn, mirror, shrink.
  let source = image
  if (turn !== 0) source = await sharp(source).rotate(turn).png().toBuffer()
  if (mirrored) source = await sharp(source).flop().png().toBuffer()

  const pixels = await sharp(source).resize(9, 8, { fit: "fill" }).grayscale().raw().toBuffer()

  let bits = ""
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits += pixels[y * 9 + x] < pixels[y * 9 + x + 1] ? "1" : "0"
    }
  }
  return BigInt("0b" + bits).toString(16).padStart(16, "0")
}

/** The hash that is saved when an image is registered. */
export const computeHash = (image: Buffer) => hashImage(image)

/** Hashes of the image in all 8 positions: 4 turns, each normal and mirrored. */
export async function computeAllHashes(image: Buffer): Promise<string[]> {
  // A small copy is enough for the turned versions, and much faster.
  const small = await sharp(image)
    .resize(256, 256, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer()

  const turns: Turn[] = [0, 90, 180, 270]
  return Promise.all([
    hashImage(image),
    ...turns.flatMap((turn) =>
      [false, true]
        .filter((mirrored) => turn !== 0 || mirrored)
        .map((mirrored) => hashImage(small, turn, mirrored))
    ),
  ])
}

/** How many of the 64 bits are different. */
export function hammingDistance(a: string, b: string): number {
  let difference = BigInt("0x" + a) ^ BigInt("0x" + b)
  let distance = 0
  while (difference > BigInt(0)) {
    distance += Number(difference & BigInt(1))
    difference >>= BigInt(1)
  }
  return distance
}

/** Compares an upload, from computeAllHashes, with one registered hash. */
export function compareHashes(hashes: string[], registered: string): { isCopy: boolean; distance: number } {
  const [asUploaded, ...turned] = hashes.map((hash) => hammingDistance(hash, registered))
  const closestTurned = Math.min(...turned)
  return {
    isCopy: asUploaded <= MATCH_THRESHOLD || closestTurned <= TURNED_MATCH_THRESHOLD,
    distance: Math.min(asUploaded, closestTurned),
  }
}

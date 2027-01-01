import sharp from 'sharp';

type Edit = { name: string; group: string; apply: (image: Buffer) => Promise<Buffer> };

const size = async (image: Buffer) => {
  const { width, height } = await sharp(image).metadata();
  return { width: width!, height: height! };
};

const jpeg = (image: Buffer, quality = 85) => sharp(image).jpeg({ quality }).toBuffer();

// Keeps the middle of the image and removes `part` of its width and height.
const crop = (part: number) => async (image: Buffer) => {
  const { width, height } = await size(image);
  return sharp(image)
    .extract({
      left: Math.round((width * part) / 2),
      top: Math.round((height * part) / 2),
      width: Math.round(width * (1 - part)),
      height: Math.round(height * (1 - part)),
    })
    .jpeg({ quality: 85 })
    .toBuffer();
};

const turn = (degrees: number) => (image: Buffer) =>
  sharp(image).rotate(degrees, { background: 'black' }).jpeg({ quality: 85 }).toBuffer();

const mirror = (image: Buffer) => sharp(image).flop().jpeg({ quality: 85 }).toBuffer();

const caption = async (image: Buffer) => {
  const { width, height } = await size(image);
  const text = `<svg width="${width}" height="${height}"><text x="${width * 0.05}" y="${height * 0.95}" font-family="sans-serif" font-size="${height * 0.08}" fill="white">@username</text></svg>`;
  return sharp(image).composite([{ input: Buffer.from(text) }]).jpeg({ quality: 85 }).toBuffer();
};

const border = async (image: Buffer) => {
  const { width, height } = await size(image);
  const x = Math.round(width * 0.05);
  const y = Math.round(height * 0.05);
  return sharp(image)
    .extend({ left: x, right: x, top: y, bottom: y, background: 'white' })
    .jpeg({ quality: 85 })
    .toBuffer();
};

const shrink = async (image: Buffer) => {
  const { width } = await size(image);
  return sharp(image).resize(Math.round(width / 4)).jpeg({ quality: 85 }).toBuffer();
};

export const EDITS: Edit[] = [
  { group: 'Quality', name: 'Strong compression', apply: (i) => jpeg(i, 30) },
  { group: 'Quality', name: 'Resized to 25%', apply: shrink },
  { group: 'Quality', name: 'Blurred', apply: (i) => sharp(i).blur(3).jpeg().toBuffer() },
  { group: 'Colour', name: '30% brighter', apply: (i) => sharp(i).modulate({ brightness: 1.3 }).jpeg().toBuffer() },
  { group: 'Colour', name: 'Black and white', apply: (i) => sharp(i).grayscale().jpeg().toBuffer() },
  { group: 'Added', name: 'Small caption', apply: caption },
  { group: 'Added', name: 'White border, 5% a side', apply: border },
  { group: 'Turned', name: 'Turned 90 degrees', apply: turn(90) },
  { group: 'Turned', name: 'Turned 180 degrees', apply: turn(180) },
  { group: 'Turned', name: 'Mirrored', apply: mirror },
  { group: 'Turned', name: 'Mirrored, then compressed', apply: async (i) => jpeg(await mirror(i), 30) },
  { group: 'Tilted', name: 'Tilted 2 degrees', apply: turn(2) },
  { group: 'Tilted', name: 'Tilted 5 degrees', apply: turn(5) },
  { group: 'Tilted', name: 'Tilted 10 degrees', apply: turn(10) },
  { group: 'Cropped', name: 'Cropped by 5%', apply: crop(0.05) },
  { group: 'Cropped', name: 'Cropped by 10%', apply: crop(0.1) },
  { group: 'Cropped', name: 'Cropped by 20%', apply: crop(0.2) },
  { group: 'Cropped', name: 'Cropped by 30%', apply: crop(0.3) },
];

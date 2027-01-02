import { existsSync } from 'fs';
import path from 'path';
import type { InferenceSession } from 'onnxruntime-node';
import sharp from 'sharp';

// Our own AI image detector: DINOv2, fine-tuned in ai-model/train.ipynb.
// The steps here must stay the same as prepare() and three_views() in that notebook.

const MODEL_FILE = path.join(process.cwd(), 'ai-model', 'model-int8.onnx');
const SHORT_SIDE = 512;
const CROP = 392;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

// Chosen on the validation images only. Between the two limits, the model is not sure.
const AI_LIMIT = 0.7662;
const NO_SIGN_LIMIT = 0.0775;

export type Detection = { answer: 'ai' | 'no-sign' | 'not-sure'; score: number };

let session: Promise<InferenceSession> | null = null;

function loadModel() {
  session ??= import('onnxruntime-node')
    .then(({ InferenceSession }) => InferenceSession.create(MODEL_FILE, { intraOpNumThreads: 1 }))
    .catch((error) => {
      session = null; // try again on the next request
      throw error;
    });
  return session;
}

/** Three square views of the image: its start, middle and end. */
export async function toViews(image: Buffer): Promise<Float32Array> {
  const upright = await sharp(image).rotate().toColourspace('srgb').removeAlpha().png().toBuffer({ resolveWithObject: true });
  const shortest = Math.min(upright.info.width, upright.info.height);

  // Every image gets the same size limit and the same compression, as in training.
  let prepared = sharp(upright.data);
  if (shortest > SHORT_SIDE) {
    const scale = SHORT_SIDE / shortest;
    prepared = prepared.resize(Math.round(upright.info.width * scale), Math.round(upright.info.height * scale), { fit: 'fill', kernel: 'lanczos3' });
  }
  const jpeg = await prepared.jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer({ resolveWithObject: true });

  let { width, height } = jpeg.info;
  let final = sharp(jpeg.data);
  if (Math.min(width, height) < CROP) {
    const scale = CROP / Math.min(width, height);
    width = Math.ceil(width * scale);
    height = Math.ceil(height * scale);
    final = final.resize(width, height, { fit: 'fill', kernel: 'cubic' });
  }
  const pixels = await final.raw().toBuffer();

  const size = CROP * CROP;
  const views = new Float32Array(3 * 3 * size);
  [0, 0.5, 1].forEach((part, view) => {
    const left = Math.round((width - CROP) * part);
    const top = Math.round((height - CROP) * part);
    for (let y = 0; y < CROP; y++) {
      for (let x = 0; x < CROP; x++) {
        const from = ((top + y) * width + left + x) * 3;
        for (let c = 0; c < 3; c++) {
          views[(view * 3 + c) * size + y * CROP + x] = (pixels[from + c] / 255 - MEAN[c]) / STD[c];
        }
      }
    }
  });
  return views;
}

/** Returns null when the model is not installed or cannot read the image. */
export async function detectWithOwnModel(image: Buffer): Promise<Detection | null> {
  if (!existsSync(MODEL_FILE)) return null;
  const start = Date.now();
  try {
    const [{ Tensor }, model, views] = await Promise.all([import('onnxruntime-node'), loadModel(), toViews(image)]);
    const output = await model.run({ pixels: new Tensor('float32', views, [3, 3, CROP, CROP]) });
    const scores = output.score.data as Float32Array;
    const score = (scores[0] + scores[1] + scores[2]) / 3;
    if (!Number.isFinite(score)) return null;
    const answer = score >= AI_LIMIT ? 'ai' : score < NO_SIGN_LIMIT ? 'no-sign' : 'not-sure';
    console.log(`Own model: ${answer}, score ${score.toFixed(3)}, ${((Date.now() - start) / 1000).toFixed(1)} s`);
    return { score, answer };
  } catch (error) {
    console.error('Own model error:', error);
    return null;
  }
}

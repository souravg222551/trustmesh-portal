import { detectWithOwnModel, type Detection } from '@/lib/detector';

export type AICheck = { checked: boolean; isAI: boolean; reason: string };

// If no check can answer, the image is unchecked. It must never count as real.
const UNAVAILABLE: AICheck = { checked: false, isAI: false, reason: 'AI check unavailable' };
const NO_SIGN: AICheck = { checked: true, isAI: false, reason: '' };
const looksAI = (score: number): AICheck => ({ checked: true, isAI: true, reason: `AI score: ${Math.round(score * 100)}%` });

async function askSightengine(image: Buffer): Promise<AICheck> {
  try {
    const formData = new FormData();
    formData.append('models', 'genai');
    formData.append('api_user', process.env.SIGHTENGINE_USER || '');
    formData.append('api_secret', process.env.SIGHTENGINE_SECRET || '');
    formData.append('media', new Blob([new Uint8Array(image)], { type: 'image/jpeg' }), 'image.jpg');

    const response = await fetch('https://api.sightengine.com/1.0/check.json', { method: 'POST', body: formData });
    const result = await response.json();
    const score = result?.type?.ai_generated;

    if (!response.ok || result?.status !== 'success' || typeof score !== 'number') {
      console.warn('Sightengine check failed:', result?.error?.message ?? response.status);
      return UNAVAILABLE;
    }
    return score > 0.6 ? looksAI(score) : NO_SIGN;
  } catch (error) {
    console.error('Sightengine error:', error);
    return UNAVAILABLE;
  }
}

type Checks = { own: (image: Buffer) => Promise<Detection | null>; sightengine: (image: Buffer) => Promise<AICheck> };

/**
 * Our own model answers first. Sightengine, which has a small free limit, is asked only when:
 *  - our model is not sure or not available, or
 *  - the image may get a certificate. Then both must find no sign of AI.
 */
export async function checkForAI(
  image: Buffer,
  forCertificate: boolean,
  { own, sightengine }: Checks = { own: detectWithOwnModel, sightengine: askSightengine }
): Promise<AICheck> {
  const detection = await own(image);
  if (detection?.answer === 'ai') return looksAI(detection.score);
  if (detection?.answer === 'no-sign' && !forCertificate) return NO_SIGN;
  return sightengine(image);
}

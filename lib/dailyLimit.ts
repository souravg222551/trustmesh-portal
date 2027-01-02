import { createHmac } from 'crypto';
import { prisma } from '@/lib/prisma';

// Sightengine's free plan covers about 400 AI checks a month, so each day is limited.
export const VISITOR_LIMIT = 10;
export const USER_LIMIT = 20;
export const SITE_LIMIT = 50;

type Limit = { allowed: true; remaining: number | null } | { allowed: false; message: string };

// An IP address is personal data, so only a keyed hash of it is saved.
function visitorKey(request: Request) {
  const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  return 'visitor:' + createHmac('sha256', process.env.CLERK_SECRET_KEY || '').update(ip).digest('hex');
}

// Adds one in a single database step, so requests at the same moment are all counted.
async function addOne(key: string, day: string) {
  const { count } = await prisma.dailyUsage.upsert({
    where: { key_day: { key, day } },
    create: { key, day, count: 1 },
    update: { count: { increment: 1 } },
  });
  return count;
}

/** Counts this check and says if it is allowed. Days start at midnight UTC. */
export async function countDailyCheck(request: Request, userId: string | null): Promise<Limit> {
  const day = new Date().toISOString().slice(0, 10);
  const limit = userId ? USER_LIMIT : VISITOR_LIMIT;

  try {
    const count = await addOne(userId ? `user:${userId}` : visitorKey(request), day);
    if (count > limit) {
      return {
        allowed: false,
        message: userId
          ? `You have used your ${USER_LIMIT} checks for today. Try again tomorrow.`
          : `You have used the ${VISITOR_LIMIT} free checks for today. Sign in to get ${USER_LIMIT}, or try again tomorrow.`,
      };
    }

    const siteCount = await addOne('site', day);
    if (siteCount === 1) await prisma.dailyUsage.deleteMany({ where: { day: { lt: day } } });
    if (siteCount > SITE_LIMIT) {
      return { allowed: false, message: 'TrustMesh has reached its limit for today. Try again tomorrow.' };
    }
    return { allowed: true, remaining: limit - count };
  } catch (error) {
    // A problem with counting should not stop people from using the site.
    console.error('Daily limit error:', error);
    return { allowed: true, remaining: null };
  }
}

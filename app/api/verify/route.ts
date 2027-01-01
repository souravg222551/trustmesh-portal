import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { compareHashes, computeAllHashes } from '@/lib/dhash';
import { countDailyCheck } from '@/lib/dailyLimit';
import { checkForAI } from '@/lib/aiCheck';
import { auth, currentUser } from '@clerk/nextjs/server';
import { randomUUID } from 'crypto';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    const data = await request.formData();
    const file = data.get('file') as File;
    const title = data.get('title') as string || "";
    const description = data.get('description') as string || "";
    const location = data.get('location') as string || "";
    const dateTaken = data.get('dateTaken') as string || "";

    if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

    // Stop here when the daily limit is used up, before the paid AI check.
    const limit = await countDailyCheck(request, userId);
    if (!limit.allowed) {
      return NextResponse.json({ status: false, error: limit.message }, { status: 429 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // 1. Run AI Detection
    const aiCheck = await checkForAI(buffer, Boolean(userId));

    // 2. Generate perceptual hashes (dHash). The first one is the image as uploaded.
    const hashes = await computeAllHashes(buffer);
    const generatedHash = hashes[0];

    // 3. Check for duplicates, including turned and mirrored copies
    const allRegistered = await prisma.imageRegistry.findMany();
    let bestMatch = null;
    let bestMatchDistance = 64;
    let lowestDistance = 64;

    for (const entry of allRegistered) {
      const { isCopy, distance } = compareHashes(hashes, entry.hash);
      lowestDistance = Math.min(lowestDistance, distance);
      if (isCopy && distance < bestMatchDistance) {
        bestMatch = entry;
        bestMatchDistance = distance;
      }
    }

    const isVerified = bestMatch !== null;

    // 4. Save new unique real image + generate certificate
    let certificateId: string | null = null;

    if (!isVerified && aiCheck.checked && !aiCheck.isAI && userId) {
      // Take the name from the signed-in account, not from the form, so it can't be faked.
      const creatorName = (await currentUser())?.fullName || "Authenticated User";

      await prisma.imageRegistry.create({
        data: { hash: generatedHash, creatorName, userId },
      });

      certificateId = `TM-${randomUUID().split('-')[0].toUpperCase()}`;
      await prisma.certificate.create({
        data: {
          certificateId,
          fileName: file.name,
          imageHash: generatedHash,
          title,
          creatorName,
          description,
          location,
          dateTaken,
        },
      });
    }

    return NextResponse.json({
      status: true,
      verified: isVerified,
      creator: isVerified
        ? bestMatch?.creatorName
        : certificateId ? "New Content Registered" : "Not registered",
      aiChecked: aiCheck.checked,
      isAI: aiCheck.isAI,
      aiReason: aiCheck.reason,
      distance: lowestDistance,
      hash: generatedHash,
      certificateId,
      remaining: limit.remaining,
    });

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ status: false, error: 'TrustMesh is not available right now. Please try again later.' }, { status: 500 });
  }
}
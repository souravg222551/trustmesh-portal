import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { auth } from '@clerk/nextjs/server';

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Sign in required' }, { status: 401 });
    }

    const data = await request.formData();
    const file = data.get('file') as File;
    if (!file) return NextResponse.json({ success: false, error: 'No file' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate the Difference Hash
    const { data: pixels } = await sharp(buffer)
      .resize(9, 8, { fit: 'fill' })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    let hash = "";
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        hash += pixels[y * 9 + x] < pixels[y * 9 + x + 1] ? "1" : "0";
      }
    }
    const hexHash = BigInt("0b" + hash).toString(16).padStart(16, '0');

    return NextResponse.json({ success: true, hash: hexHash });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
import { NextResponse } from 'next/server';
import { computeHash } from '@/lib/dhash';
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

    const hash = await computeHash(buffer);

    return NextResponse.json({ success: true, hash });
  } catch (error) {
    console.error('Hash error:', error);
    return NextResponse.json({ success: false, error: 'This image could not be read.' }, { status: 500 });
  }
}
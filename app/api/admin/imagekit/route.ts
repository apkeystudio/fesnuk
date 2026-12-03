import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.imagekitApi.findMany({
      orderBy: { create_at: 'desc' },
    });
    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET imagekit_api error:', err);
    return NextResponse.json(
      { error: 'Failed to load ImageKit configurations.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const url = String(body.url ?? '').trim();
    const public_key = String(body.public_key ?? '').trim();
    const private_key = String(body.private_key ?? '').trim();

    if (!name || !url || !public_key || !private_key) {
      return NextResponse.json(
        { error: 'Name, URL, Public Key, and Private Key are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.imagekitApi.create({
      data: { name, url, public_key, private_key },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/imagekit');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST imagekit_api error:', err);
    return NextResponse.json(
      { error: 'Failed to save ImageKit configuration.' },
      { status: 500 }
    );
  }
}

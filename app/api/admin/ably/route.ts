import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.ablyApi.findMany({
      orderBy: { create_at: 'desc' },
    });
    return NextResponse.json(
      { items },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET ably_api error:', err);
    return NextResponse.json(
      { error: 'Failed to load Ably API configurations.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const name = String(body.name ?? '').trim();
    const key = String(body.key ?? '').trim();

    if (!name || !key) {
      return NextResponse.json(
        { error: 'Name and Ably API Key are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.ablyApi.create({
      data: { name, key },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/ably');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST ably_api error:', err);
    return NextResponse.json(
      { error: 'Failed to save Ably API configuration.' },
      { status: 500 }
    );
  }
}

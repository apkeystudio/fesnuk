import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.mongodbServer.findMany({
      orderBy: { create_at: 'desc' },
    });
    return NextResponse.json(
      { items },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET mongodb_server error:', err);
    return NextResponse.json(
      { error: 'Failed to load MongoDB server configurations.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const name = String(body.name ?? '').trim();
    const url_mongodb = String(body.url_mongodb ?? '').trim();

    if (!name || !url_mongodb) {
      return NextResponse.json(
        { error: 'Name and MongoDB URL are required.' },
        { status: 400 }
      );
    }

    if (
      !url_mongodb.startsWith('mongodb://') &&
      !url_mongodb.startsWith('mongodb+srv://')
    ) {
      return NextResponse.json(
        { error: 'MongoDB URL must start with mongodb:// or mongodb+srv://.' },
        { status: 400 }
      );
    }

    const item = await prisma.mongodbServer.create({
      data: { name, url_mongodb },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/mongodb');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST mongodb_server error:', err);
    return NextResponse.json(
      { error: 'Failed to save MongoDB server configuration.' },
      { status: 500 }
    );
  }
}

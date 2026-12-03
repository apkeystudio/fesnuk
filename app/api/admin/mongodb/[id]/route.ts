import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/mongodb/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    const item = await prisma.mongodbServer.findUnique({
      where: { id: numericId },
    });
    if (!item) {
      return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { item },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET mongodb_server [id] error:', err);
    return NextResponse.json(
      { error: 'Failed to load MongoDB server configuration.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/admin/mongodb/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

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

    const item = await prisma.mongodbServer.update({
      where: { id: numericId },
      data: { name, url_mongodb },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/mongodb');
    revalidatePath(`/admin/mongodb/edit/${numericId}`);
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH mongodb_server error:', err);
    return NextResponse.json(
      { error: 'Failed to update MongoDB server configuration.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/mongodb/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    await prisma.mongodbServer.delete({ where: { id: numericId } });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/mongodb');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE mongodb_server error:', err);
    return NextResponse.json(
      { error: 'Failed to delete MongoDB server configuration.' },
      { status: 500 }
    );
  }
}

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/ably/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    const item = await prisma.ablyApi.findUnique({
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
    console.error('GET ably_api [id] error:', err);
    return NextResponse.json(
      { error: 'Failed to load Ably API configuration.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/admin/ably/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const name = String(body.name ?? '').trim();
    const key = String(body.key ?? '').trim();

    if (!name || !key) {
      return NextResponse.json(
        { error: 'Name and Ably API Key are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.ablyApi.update({
      where: { id: numericId },
      data: { name, key },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/ably');
    revalidatePath(`/admin/ably/edit/${numericId}`);
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH ably_api error:', err);
    return NextResponse.json(
      { error: 'Failed to update Ably API configuration.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/ably/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    await prisma.ablyApi.delete({ where: { id: numericId } });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/ably');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE ably_api error:', err);
    return NextResponse.json(
      { error: 'Failed to delete Ably API configuration.' },
      { status: 500 }
    );
  }
}

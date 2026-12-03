import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/admin/imagekit/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const url = String(body.url ?? '').trim();
    const public_key = String(body.public_key ?? '').trim();
    const private_key = String(body.private_key ?? '').trim();

    if (!name || !url || !public_key || !private_key) {
      return NextResponse.json(
        { error: 'All fields are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.imagekitApi.update({
      where: { id: numericId },
      data: { name, url, public_key, private_key },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/imagekit');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH imagekit_api error:', err);
    return NextResponse.json(
      { error: 'Failed to update ImageKit configuration.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/imagekit/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }
    await prisma.imagekitApi.delete({ where: { id: numericId } });
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/imagekit');
    revalidatePath('/admin/dashboard');
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE imagekit_api error:', err);
    return NextResponse.json(
      { error: 'Failed to delete ImageKit configuration.' },
      { status: 500 }
    );
  }
}

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/admin/pusher/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }

    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const app_id = String(body.app_id ?? '').trim();
    const key = String(body.key ?? '').trim();
    const secret = String(body.secret ?? '').trim();
    const cluster = String(body.cluster ?? '').trim();

    if (!name || !app_id || !key || !secret || !cluster) {
      return NextResponse.json(
        { error: 'All fields are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.pusherData.update({
      where: { id: numericId },
      data: { name, app_id, key, secret, cluster },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/pusher');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH pusher_data error:', err);
    return NextResponse.json(
      { error: 'Failed to update Pusher configuration.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/pusher/[id]'>
) {
  try {
    const { id } = await ctx.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: 'Invalid ID.' }, { status: 400 });
    }
    await prisma.pusherData.delete({ where: { id: numericId } });
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/pusher');
    revalidatePath('/admin/dashboard');
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE pusher_data error:', err);
    return NextResponse.json(
      { error: 'Failed to delete Pusher configuration.' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const items = await prisma.pusherData.findMany({
      orderBy: { create_at: 'desc' },
    });
    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET pusher_data error:', err);
    return NextResponse.json(
      { error: 'Failed to load Pusher configurations.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const app_id = String(body.app_id ?? '').trim();
    const key = String(body.key ?? '').trim();
    const secret = String(body.secret ?? '').trim();
    const cluster = String(body.cluster ?? '').trim();

    if (!name || !app_id || !key || !secret || !cluster) {
      return NextResponse.json(
        { error: 'Name, App ID, Key, Secret, and Cluster are required.' },
        { status: 400 }
      );
    }

    const item = await prisma.pusherData.create({
      data: { name, app_id, key, secret, cluster },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/pusher');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST pusher_data error:', err);
    return NextResponse.json(
      { error: 'Failed to save Pusher configuration.' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import {
  listNotificationsForUser,
  markAllNotificationsRead,
} from '@/lib/mongodb-chat';

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const notifications = await listNotificationsForUser(authUser.uuid);
    return NextResponse.json(
      { notifications },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }
}

export async function PATCH() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await markAllNotificationsRead(authUser.uuid);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/notifications error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui notifikasi.' },
      { status: 500 }
    );
  }
}

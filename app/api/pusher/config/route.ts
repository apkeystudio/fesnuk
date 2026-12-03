import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { getPublicPusherConfigs } from '@/lib/pusher-rotator';

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const configs = await getPublicPusherConfigs();
    return NextResponse.json(
      { configs },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/pusher/config error:', err);
    return NextResponse.json({ configs: [] }, { status: 200 });
  }
}

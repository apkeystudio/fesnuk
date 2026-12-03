import { NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';

export async function GET(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const username = String(searchParams.get('username') ?? '')
      .trim()
      .replace(/^@/, '')
      .toLowerCase();

    if (!username) {
      return NextResponse.json({ user: null }, { status: 400 });
    }

    const found = await prisma.user.findFirst({
      where: { username: { equals: username, mode: 'insensitive' } },
      include: { profile: true },
    });

    return NextResponse.json(
      { user: found ? mapDbUserToAppUser(found) : null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    unstable_rethrow(err);
    console.error('Profile lookup error:', err);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}

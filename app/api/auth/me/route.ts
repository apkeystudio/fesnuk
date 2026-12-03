import { NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();

    const recentUsers = await prisma.user.findMany({
      take: 25,
      orderBy: { create_at: 'desc' },
      include: { profile: true },
    });

    return NextResponse.json({
      user: authUser ? mapDbUserToAppUser(authUser) : null,
      dbUsers: recentUsers.map(mapDbUserToAppUser),
    });
  } catch (err) {
    unstable_rethrow(err);
    console.error('Session check error:', err);
    return NextResponse.json({ user: null, dbUsers: [] }, { status: 200 });
  }
}

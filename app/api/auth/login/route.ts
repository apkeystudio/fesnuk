import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  getSessionCookieOptions,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier ?? body.email ?? '').trim();
    const password = String(body.password ?? '');
    const keepLoggedIn = body.keepLoggedIn !== false;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Email/phone and password are required.' },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: identifier, mode: 'insensitive' } },
          { username: { equals: identifier, mode: 'insensitive' } },
          ...(identifier !== '-' ? [{ phone: identifier }] : []),
        ],
      },
      include: { profile: true },
    });

    if (!dbUser || !verifyPassword(password, dbUser.password_hash)) {
      return NextResponse.json(
        { error: 'The email/phone or password you entered is incorrect.' },
        { status: 401 }
      );
    }

    const token = signSessionToken(dbUser.uuid);
    const response = NextResponse.json({
      user: mapDbUserToAppUser(dbUser),
    });
    response.cookies.set({
      ...getSessionCookieOptions(keepLoggedIn),
      value: token,
    });
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json(
      { error: 'Failed to sign in. Please try again.' },
      { status: 500 }
    );
  }
}

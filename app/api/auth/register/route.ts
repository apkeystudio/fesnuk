import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  getSessionCookieOptions,
  hashPassword,
  signSessionToken,
} from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import { makeAvatar, makeIllustration } from '@/lib/avatar';

const MONTH_INDEX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

function sanitizeUsernameBase(first: string, last: string): string {
  const clean = `${first}.${last}`
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '')
    .replace(/^\.+|\.+$/g, '');
  return clean || 'user';
}

async function generateUniqueUsername(first: string, last: string): Promise<string> {
  const base = sanitizeUsernameBase(first, last);
  const existing = await prisma.user.findUnique({ where: { username: base } });
  if (!existing) return base;

  for (let i = 0; i < 5; i++) {
    const suffix = crypto.randomInt(100, 9999);
    const candidate = `${base}.${suffix}`;
    const taken = await prisma.user.findUnique({ where: { username: candidate } });
    if (!taken) return candidate;
  }
  return `${base}.${Date.now()}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const firstName = String(body.firstName ?? '').trim();
    const lastName = String(body.lastName ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const birthMonth = String(body.birthMonth ?? '').trim();
    const birthDay = Number(body.birthDay);
    const birthYear = Number(body.birthYear);
    const genderRaw = String(body.gender ?? '').toLowerCase();

    if (!firstName || !lastName) {
      return NextResponse.json(
        { error: 'First name and last name are required.' },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const monthIdx = MONTH_INDEX[birthMonth];
    if (
      monthIdx === undefined ||
      !Number.isInteger(birthDay) ||
      birthDay < 1 ||
      birthDay > 31 ||
      !Number.isInteger(birthYear) ||
      birthYear < 1900 ||
      birthYear > 2025
    ) {
      return NextResponse.json(
        { error: 'Please select a valid birthday.' },
        { status: 400 }
      );
    }

    if (genderRaw !== 'male' && genderRaw !== 'female') {
      return NextResponse.json(
        { error: 'Please select your gender.' },
        { status: 400 }
      );
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { error: 'An account with this email is already registered.' },
        { status: 409 }
      );
    }

    const username = await generateUniqueUsername(firstName, lastName);
    const passwordHash = hashPassword(password);
    const birthDate = new Date(Date.UTC(birthYear, monthIdx, birthDay));
    const initials = `${firstName[0] || 'F'}${lastName[0] || 'U'}`.toUpperCase();

    const createdUser = await prisma.user.create({
      data: {
        username,
        email,
        password_hash: passwordHash,
        phone: phone || '-',
        first_name: firstName,
        last_name: lastName,
        birth_day: birthDate,
        gender: genderRaw,
        profile: {
          create: {
            profile_picture: makeAvatar(initials, '#4267b2', '#1d3557', '#ffffff', 'person'),
            banner_picture: makeIllustration(
              `Welcome, ${firstName}!`,
              'Your Fesnuk Timeline',
              '#3b5998',
              '#1d3557'
            ),
            bio: 'New on Fesnuk! Happy to connect with friends.',
            workplace: 'Fesnuk Member',
            current_city: 'Indonesia',
          },
        },
      },
      include: { profile: true },
    });

    const token = signSessionToken(createdUser.uuid);
    const response = NextResponse.json(
      { user: mapDbUserToAppUser(createdUser) },
      { status: 201 }
    );
    response.cookies.set({
      ...getSessionCookieOptions(true),
      value: token,
    });
    return response;
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json(
      { error: 'Failed to create account. Please try again.' },
      { status: 500 }
    );
  }
}

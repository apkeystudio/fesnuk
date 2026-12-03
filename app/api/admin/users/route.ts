import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { makeAvatar, makeIllustration } from '@/lib/avatar';

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { create_at: 'desc' },
      include: { profile: true },
    });

    const sanitized = users.map(({ password_hash: _ph, ...rest }) => {
      void _ph;
      return rest;
    });

    return NextResponse.json({ users: sanitized });
  } catch (err) {
    console.error('Admin GET users error:', err);
    return NextResponse.json({ error: 'Failed to load users.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const first_name = String(body.first_name ?? '').trim();
    const last_name = String(body.last_name ?? '').trim();
    const username = String(body.username ?? '').trim().toLowerCase();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const genderRaw = String(body.gender ?? 'male').toLowerCase();
    const birthDayStr = String(body.birth_day ?? '1999-01-01');
    const bio = typeof body.bio === 'string' ? body.bio.trim() : '';
    const current_city = typeof body.current_city === 'string' ? body.current_city.trim() : '';
    const workplace = typeof body.workplace === 'string' ? body.workplace.trim() : '';

    if (!first_name || !last_name || !email || !username || password.length < 6) {
      return NextResponse.json(
        { error: 'First name, last name, username, email, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    if (genderRaw !== 'male' && genderRaw !== 'female') {
      return NextResponse.json({ error: 'Invalid gender.' }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Email or username is already in use.' },
        { status: 409 }
      );
    }

    const birthDate = new Date(birthDayStr);
    if (Number.isNaN(birthDate.getTime())) {
      return NextResponse.json({ error: 'Invalid birth date.' }, { status: 400 });
    }

    const initials = `${first_name[0] || 'F'}${last_name[0] || 'U'}`.toUpperCase();

    const created = await prisma.user.create({
      data: {
        first_name,
        last_name,
        username,
        email,
        phone: phone || '-',
        password_hash: hashPassword(password),
        birth_day: birthDate,
        gender: genderRaw,
        profile: {
          create: {
            profile_picture: makeAvatar(initials, '#4267b2', '#1d3557', '#ffffff', 'person'),
            banner_picture: makeIllustration(
              `Welcome, ${first_name}!`,
              'Your Fesnuk Timeline',
              '#3b5998',
              '#1d3557'
            ),
            bio: bio || 'New on Fesnuk!',
            current_city: current_city || 'Indonesia',
            workplace: workplace || 'Fesnuk Member',
          },
        },
      },
      include: { profile: true },
    });

    const { password_hash: _ph, ...safeUser } = created;
    void _ph;
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/user');
    revalidatePath('/admin/dashboard');
    return NextResponse.json({ user: safeUser }, { status: 201 });
  } catch (err) {
    console.error('Admin POST user error:', err);
    return NextResponse.json({ error: 'Failed to create user.' }, { status: 500 });
  }
}

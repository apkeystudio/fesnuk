import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { Gender, RelationshipStatus } from '@prisma/client';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';

const VALID_RELATIONSHIPS = new Set<RelationshipStatus>([
  'single',
  'in_a_relationship',
  'engaged',
  'married',
  'complicated',
  'separated',
  'divorced',
  'widowed',
]);

function trimOrNull(value: unknown, maxLen: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = String(value).trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json(
      { user: mapDbUserToAppUser(authUser) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Profile fetch error:', err);
    return NextResponse.json(
      { error: 'Failed to load profile.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;

    // User table fields
    const first_name =
      typeof body.first_name === 'string'
        ? body.first_name.trim().slice(0, 60)
        : undefined;
    const last_name =
      typeof body.last_name === 'string'
        ? body.last_name.trim().slice(0, 60)
        : undefined;
    const usernameRaw =
      typeof body.username === 'string'
        ? body.username.trim().toLowerCase().slice(0, 60)
        : undefined;
    const emailRaw =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase().slice(0, 120)
        : undefined;
    const phone =
      typeof body.phone === 'string'
        ? body.phone.trim().slice(0, 40)
        : undefined;
    const genderRaw =
      typeof body.gender === 'string'
        ? body.gender.trim().toLowerCase()
        : undefined;
    const birthDayRaw =
      typeof body.birth_day === 'string' ? body.birth_day.trim() : undefined;

    if (first_name !== undefined && !first_name) {
      return NextResponse.json(
        { error: 'Nama depan tidak boleh kosong.' },
        { status: 400 }
      );
    }
    if (last_name !== undefined && !last_name) {
      return NextResponse.json(
        { error: 'Nama belakang tidak boleh kosong.' },
        { status: 400 }
      );
    }
    if (usernameRaw !== undefined && !/^[a-z0-9_.-]{3,60}$/.test(usernameRaw)) {
      return NextResponse.json(
        { error: 'Username minimal 3 karakter (huruf kecil, angka, ., _, -).' },
        { status: 400 }
      );
    }
    if (emailRaw !== undefined && !emailRaw.includes('@')) {
      return NextResponse.json(
        { error: 'Format email tidak valid.' },
        { status: 400 }
      );
    }

    let validGender: Gender | undefined;
    if (genderRaw !== undefined) {
      if (genderRaw !== 'male' && genderRaw !== 'female') {
        return NextResponse.json(
          { error: 'Gender harus male atau female.' },
          { status: 400 }
        );
      }
      validGender = genderRaw;
    }

    let parsedBirthDay: Date | undefined;
    if (birthDayRaw !== undefined) {
      const dt = new Date(birthDayRaw);
      if (Number.isNaN(dt.getTime())) {
        return NextResponse.json(
          { error: 'Tanggal lahir tidak valid.' },
          { status: 400 }
        );
      }
      parsedBirthDay = dt;
    }

    if (usernameRaw && usernameRaw !== authUser.username) {
      const conflict = await prisma.user.findFirst({
        where: { username: usernameRaw, NOT: { uuid: authUser.uuid } },
      });
      if (conflict) {
        return NextResponse.json(
          { error: 'Username sudah dipakai pengguna lain.' },
          { status: 409 }
        );
      }
    }

    if (emailRaw && emailRaw !== authUser.email) {
      const conflict = await prisma.user.findFirst({
        where: { email: emailRaw, NOT: { uuid: authUser.uuid } },
      });
      if (conflict) {
        return NextResponse.json(
          { error: 'Email sudah dipakai pengguna lain.' },
          { status: 409 }
        );
      }
    }

    // UserProfile table fields (supporting both snake_case DB keys and legacy camel/short keys)
    const bio = trimOrNull(body.bio, 500);
    const current_city = trimOrNull(
      body.current_city !== undefined ? body.current_city : body.location,
      120
    );
    const hometown = trimOrNull(body.hometown, 120);
    const workplace = trimOrNull(
      body.workplace !== undefined ? body.workplace : body.work,
      120
    );
    const job_title = trimOrNull(body.job_title, 120);
    const education = trimOrNull(body.education, 160);
    const website = trimOrNull(body.website, 240);
    const profile_picture = trimOrNull(body.profile_picture, 500);
    const banner_picture = trimOrNull(body.banner_picture, 500);

    let relationship_status: RelationshipStatus | null | undefined;
    if (body.relationship_status !== undefined) {
      if (body.relationship_status === null || body.relationship_status === '') {
        relationship_status = null;
      } else {
        const relStr = String(body.relationship_status).trim() as RelationshipStatus;
        if (!VALID_RELATIONSHIPS.has(relStr)) {
          return NextResponse.json(
            { error: 'Status hubungan tidak valid.' },
            { status: 400 }
          );
        }
        relationship_status = relStr;
      }
    }

    const updated = await prisma.user.update({
      where: { uuid: authUser.uuid },
      data: {
        ...(first_name !== undefined ? { first_name } : {}),
        ...(last_name !== undefined ? { last_name } : {}),
        ...(usernameRaw !== undefined ? { username: usernameRaw } : {}),
        ...(emailRaw !== undefined ? { email: emailRaw } : {}),
        ...(phone !== undefined ? { phone: phone || '-' } : {}),
        ...(validGender !== undefined ? { gender: validGender } : {}),
        ...(parsedBirthDay !== undefined ? { birth_day: parsedBirthDay } : {}),
        profile: {
          upsert: {
            create: {
              bio: bio ?? 'New on Fesnuk! Happy to connect with friends.',
              current_city: current_city ?? 'Indonesia',
              hometown: hometown ?? null,
              workplace: workplace ?? null,
              job_title: job_title ?? null,
              education: education ?? null,
              website: website ?? null,
              profile_picture: profile_picture ?? null,
              banner_picture: banner_picture ?? null,
              relationship_status: relationship_status ?? null,
            },
            update: {
              ...(bio !== undefined ? { bio } : {}),
              ...(current_city !== undefined ? { current_city } : {}),
              ...(hometown !== undefined ? { hometown } : {}),
              ...(workplace !== undefined ? { workplace } : {}),
              ...(job_title !== undefined ? { job_title } : {}),
              ...(education !== undefined ? { education } : {}),
              ...(website !== undefined ? { website } : {}),
              ...(profile_picture !== undefined ? { profile_picture } : {}),
              ...(banner_picture !== undefined ? { banner_picture } : {}),
              ...(relationship_status !== undefined
                ? { relationship_status }
                : {}),
            },
          },
        },
      },
      include: { profile: true },
    });

    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/user');
    revalidatePath('/admin/dashboard');

    return NextResponse.json({
      user: mapDbUserToAppUser(updated),
    });
  } catch (err) {
    console.error('Profile update error:', err);
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}

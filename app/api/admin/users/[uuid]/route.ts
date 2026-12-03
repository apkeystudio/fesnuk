import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/admin/users/[uuid]'>
) {
  try {
    const { uuid } = await ctx.params;
    const body = await req.json();

    const first_name = typeof body.first_name === 'string' ? body.first_name.trim() : undefined;
    const last_name = typeof body.last_name === 'string' ? body.last_name.trim() : undefined;
    const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined;
    const genderRaw = typeof body.gender === 'string' ? body.gender.toLowerCase() : undefined;
    const bio = typeof body.bio === 'string' ? body.bio.trim() : undefined;
    const current_city =
      typeof body.current_city === 'string' ? body.current_city.trim() : undefined;
    const workplace = typeof body.workplace === 'string' ? body.workplace.trim() : undefined;
    const education = typeof body.education === 'string' ? body.education.trim() : undefined;

    if (genderRaw && genderRaw !== 'male' && genderRaw !== 'female') {
      return NextResponse.json({ error: 'Invalid gender.' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { uuid },
      data: {
        ...(first_name ? { first_name } : {}),
        ...(last_name ? { last_name } : {}),
        ...(phone !== undefined ? { phone: phone || '-' } : {}),
        ...(genderRaw ? { gender: genderRaw as 'male' | 'female' } : {}),
        profile: {
          upsert: {
            create: {
              bio: bio ?? null,
              current_city: current_city ?? null,
              workplace: workplace ?? null,
              education: education ?? null,
            },
            update: {
              ...(bio !== undefined ? { bio: bio || null } : {}),
              ...(current_city !== undefined ? { current_city: current_city || null } : {}),
              ...(workplace !== undefined ? { workplace: workplace || null } : {}),
              ...(education !== undefined ? { education: education || null } : {}),
            },
          },
        },
      },
      include: { profile: true },
    });

    const { password_hash: _ph, ...safeUser } = updated;
    void _ph;
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/user');
    revalidatePath('/admin/dashboard');
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error('Admin PATCH user error:', err);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/admin/users/[uuid]'>
) {
  try {
    const { uuid } = await ctx.params;
    await prisma.user.delete({ where: { uuid } });
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/user');
    revalidatePath('/admin/dashboard');
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Admin DELETE user error:', err);
    return NextResponse.json({ error: 'Failed to delete user.' }, { status: 500 });
  }
}

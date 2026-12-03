import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import UsersManager, { AdminUserRecord } from '@/components/admin/UsersManager';

async function UsersContent() {
  await connection();

  const dbUsers = await prisma.user.findMany({
    orderBy: { create_at: 'desc' },
    include: { profile: true },
  });

  const initialUsers: AdminUserRecord[] = dbUsers.map((u) => ({
    id: u.id,
    uuid: u.uuid,
    username: u.username,
    email: u.email,
    phone: u.phone,
    first_name: u.first_name,
    last_name: u.last_name,
    birth_day: u.birth_day.toISOString(),
    gender: u.gender,
    create_at: u.create_at.toISOString(),
    profile: u.profile
      ? {
          profile_picture: u.profile.profile_picture,
          bio: u.profile.bio,
          current_city: u.profile.current_city,
          workplace: u.profile.workplace,
          education: u.profile.education,
        }
      : null,
  }));

  const cacheKey = dbUsers
    .map((u) => `${u.uuid}:${u.update_at.toISOString()}:${u.profile?.update_at.toISOString() ?? ''}`)
    .join('|');

  return <UsersManager key={cacheKey} initialUsers={initialUsers} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat pengguna dari PostgreSQL...
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}

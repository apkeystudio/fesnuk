import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Inter } from 'next/font/google';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import AdminShell from '@/components/admin/AdminShell';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Nexus Admin - Simple & Clean Dashboard',
  description: 'Admin Dashboard with PostgreSQL & Prisma',
};

async function AdminShellWithData({ children }: { children: React.ReactNode }) {
  await connection();

  const [
    usersCount,
    imagekitCount,
    pusherCount,
    mongodbCount,
    ablyCount,
    authDbUser,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.imagekitApi.count(),
    prisma.pusherData.count(),
    prisma.mongodbServer.count(),
    prisma.ablyApi.count(),
    getAuthenticatedDbUser(),
  ]);

  const mappedUser = authDbUser ? mapDbUserToAppUser(authDbUser) : null;

  return (
    <AdminShell
      counts={{
        users: usersCount,
        imagekit: imagekitCount,
        pusher: pusherCount,
        mongodb: mongodbCount,
        ably: ablyCount,
      }}
      adminUser={
        mappedUser
          ? {
              name: mappedUser.name,
              email: mappedUser.email,
              avatar: mappedUser.avatar,
            }
          : null
      }
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${inter.className} min-h-screen bg-slate-50 text-slate-800 antialiased selection:bg-primary-100 selection:text-primary-700`}
    >
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm font-medium">
            Memuat Nexus Admin...
          </div>
        }
      >
        <AdminShellWithData>{children}</AdminShellWithData>
      </Suspense>
    </div>
  );
}

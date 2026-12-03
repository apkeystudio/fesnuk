import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import DashboardClient, {
  ChartSeries,
  DashboardUserRow,
} from '@/components/admin/DashboardClient';

function buildChartSeries(dates: Date[]): {
  '7d': ChartSeries;
  '30d': ChartSeries;
  '1y': ChartSeries;
} {
  const now = new Date();
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const labels7: string[] = [];
  const actual7: number[] = [];
  const target7: number[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    labels7.push(dayNames[d.getDay()]);
    const count = dates.filter(
      (dt) =>
        dt.getFullYear() === d.getFullYear() &&
        dt.getMonth() === d.getMonth() &&
        dt.getDate() === d.getDate()
    ).length;
    actual7.push(count);
    target7.push(Math.max(2, count + 1));
  }

  const labels30 = ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'];
  const actual30 = [0, 0, 0, 0];
  for (const dt of dates) {
    const diffDays = Math.floor(
      (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays >= 0 && diffDays < 28) {
      const bucket = 3 - Math.floor(diffDays / 7);
      actual30[bucket] += 1;
    }
  }
  const target30 = actual30.map((v) => Math.max(3, v + 2));

  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const labels1y: string[] = [];
  const actual1y: number[] = [];
  for (let i = 5; i >= 0; i--) {
    const mDate = new Date(now.getFullYear(), now.getMonth() - i * 2, 1);
    labels1y.push(monthNames[mDate.getMonth()]);
    const count = dates.filter((dt) => {
      const mDiff =
        (now.getFullYear() - dt.getFullYear()) * 12 +
        (now.getMonth() - dt.getMonth());
      return mDiff >= i * 2 && mDiff < (i + 1) * 2;
    }).length;
    actual1y.push(count);
  }
  const target1y = actual1y.map((v) => Math.max(4, v + 2));

  return {
    '7d': { labels: labels7, actual: actual7, target: target7 },
    '30d': { labels: labels30, actual: actual30, target: target30 },
    '1y': { labels: labels1y, actual: actual1y, target: target1y },
  };
}

async function DashboardContent() {
  await connection();

  const [
    totalUsers,
    maleUsers,
    femaleUsers,
    totalProfiles,
    totalImagekit,
    totalPusher,
    allUserDates,
    recentUsersDb,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { gender: 'male' } }),
    prisma.user.count({ where: { gender: 'female' } }),
    prisma.userProfile.count(),
    prisma.imagekitApi.count(),
    prisma.pusherData.count(),
    prisma.user.findMany({ select: { create_at: true } }),
    prisma.user.findMany({
      take: 10,
      orderBy: { create_at: 'desc' },
      include: { profile: true },
    }),
  ]);

  const chartSets = buildChartSeries(allUserDates.map((u) => u.create_at));
  const recentUsers: DashboardUserRow[] = recentUsersDb.map((u) => ({
    id: u.id,
    uuid: u.uuid,
    first_name: u.first_name,
    last_name: u.last_name,
    username: u.username,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    create_at: u.create_at.toISOString(),
    avatar: u.profile?.profile_picture || null,
  }));

  return (
    <DashboardClient
      counts={{
        totalUsers,
        maleUsers,
        femaleUsers,
        totalProfiles,
        totalImagekit,
        totalPusher,
      }}
      chartSets={chartSets}
      recentUsers={recentUsers}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data dashboard dari PostgreSQL...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

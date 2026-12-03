import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import PusherManager, { PusherRecord } from '@/components/admin/PusherManager';

async function PusherContent() {
  await connection();

  const rows = await prisma.pusherData.findMany({
    orderBy: { create_at: 'desc' },
  });

  const initialItems: PusherRecord[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    app_id: r.app_id,
    key: r.key,
    secret: r.secret,
    cluster: r.cluster,
    create_at: r.create_at.toISOString(),
    update_at: r.update_at.toISOString(),
  }));

  const cacheKey = initialItems.map((i) => `${i.id}:${i.update_at}`).join('|');

  return <PusherManager key={cacheKey} initialItems={initialItems} />;
}

export default function AdminPusherPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data Pusher dari PostgreSQL...
        </div>
      }
    >
      <PusherContent />
    </Suspense>
  );
}

import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import AblyManager, { AblyRecord } from '@/components/admin/AblyManager';

async function AblyContent() {
  await connection();

  const rows = await prisma.ablyApi.findMany({
    orderBy: { create_at: 'desc' },
  });

  const initialItems: AblyRecord[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    key: row.key,
    create_at: row.create_at.toISOString(),
    update_at: row.update_at.toISOString(),
  }));

  return <AblyManager initialItems={initialItems} />;
}

export default function AdminAblyPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data Ably dari PostgreSQL...
        </div>
      }
    >
      <AblyContent />
    </Suspense>
  );
}
import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import MongodbManager, { MongodbRecord } from '@/components/admin/MongodbManager';

async function MongodbContent() {
  await connection();

  const rows = await prisma.mongodbServer.findMany({
    orderBy: { create_at: 'desc' },
  });

  const initialItems: MongodbRecord[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    url_mongodb: r.url_mongodb,
    create_at: r.create_at.toISOString(),
    update_at: r.update_at.toISOString(),
  }));

  const cacheKey = initialItems.map((i) => `${i.id}:${i.update_at}`).join('|');

  return <MongodbManager key={cacheKey} initialItems={initialItems} />;
}

export default function AdminMongodbPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data MongoDB Server dari PostgreSQL...
        </div>
      }
    >
      <MongodbContent />
    </Suspense>
  );
}

import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import ImagekitManager, { ImagekitRecord } from '@/components/admin/ImagekitManager';

async function ImagekitContent() {
  await connection();

  const rows = await prisma.imagekitApi.findMany({
    orderBy: { create_at: 'desc' },
  });

  const initialItems: ImagekitRecord[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    url: r.url,
    public_key: r.public_key,
    private_key: r.private_key,
    create_at: r.create_at.toISOString(),
    update_at: r.update_at.toISOString(),
  }));

  const cacheKey = initialItems.map((i) => `${i.id}:${i.update_at}`).join('|');

  return <ImagekitManager key={cacheKey} initialItems={initialItems} />;
}

export default function AdminImagekitPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data ImageKit dari PostgreSQL...
        </div>
      }
    >
      <ImagekitContent />
    </Suspense>
  );
}

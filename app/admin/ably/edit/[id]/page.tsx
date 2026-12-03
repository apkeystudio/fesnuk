import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import AblyEditForm from './edit';

async function AblyEditContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId < 1) {
    notFound();
  }

  const item = await prisma.ablyApi.findUnique({
    where: { id: numericId },
  });

  if (!item) {
    notFound();
  }

  return (
    <AblyEditForm
      item={{ id: item.id, name: item.name, key: item.key }}
    />
  );
}

export default function AblyEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat konfigurasi Ably...
        </div>
      }
    >
      <AblyEditContent params={params} />
    </Suspense>
  );
}

import React, { Suspense } from 'react';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import MongodbEditForm from './edit';

async function MongodbEditContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) {
    notFound();
  }

  const row = await prisma.mongodbServer.findUnique({
    where: { id: numericId },
  });
  if (!row) {
    notFound();
  }

  return (
    <MongodbEditForm
      item={{
        id: row.id,
        name: row.name,
        url_mongodb: row.url_mongodb,
      }}
    />
  );
}

export default function MongodbEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200/70 rounded-2xl p-6 text-sm text-slate-500">
          Memuat data MongoDB Server...
        </div>
      }
    >
      <MongodbEditContent params={params} />
    </Suspense>
  );
}

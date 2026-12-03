import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import SocialRouteMarker from '@/components/SocialRouteMarker';

async function HandleRouteGuard({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  let decoded = handle;
  try {
    decoded = decodeURIComponent(handle);
  } catch {
    notFound();
  }

  if (!decoded.startsWith('@') || decoded.length < 2) {
    notFound();
  }

  return <SocialRouteMarker route="profile" />;
}

export default function UserHandleProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense
      fallback={<SocialRouteMarker route="profile" />}
    >
      <HandleRouteGuard params={params} />
    </Suspense>
  );
}

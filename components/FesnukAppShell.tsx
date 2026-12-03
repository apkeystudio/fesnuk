'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import FesnukApp from './FesnukApp';

const SOCIAL_ROUTES = [
  '/events',
  '/feed',
  '/friends',
  '/groups',
  '/marketplace',
  '/memories',
  '/messenger',
  '/pages',
  '/profile',
  '/saved',
  '/watch',
];

function isSocialRoute(pathname: string) {
  if (pathname === '/' || pathname === '/login') return true;

  if (pathname.startsWith('/@')) {
    const handle = pathname.slice(2).split('/')[0];
    try {
      return decodeURIComponent(handle).length > 0;
    } catch {
      return false;
    }
  }

  return SOCIAL_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export default function FesnukAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return isSocialRoute(pathname) ? (
    <>
      <FesnukApp />
      {children}
    </>
  ) : (
    children
  );
}

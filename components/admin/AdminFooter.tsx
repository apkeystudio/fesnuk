import React from 'react';
import Link from 'next/link';
import { Database } from 'lucide-react';

interface AdminFooterProps {
  counts: {
    users: number;
    imagekit: number;
    pusher: number;
    mongodb: number;
    ably: number;
  };
}

export default function AdminFooter({ counts }: AdminFooterProps) {
  return (
    <footer className="fixed bottom-0 right-0 left-0 lg:left-64 z-30 bg-white/90 backdrop-blur-md border-t border-slate-200/80 px-4 sm:px-8 py-3.5 text-xs text-slate-500">
      <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-primary-600" />
          <span>
            <strong className="font-semibold text-slate-800">Nexus Admin</strong> · PostgreSQL &amp; Prisma ORM
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link href="/admin/user" className="hover:text-primary-600 transition-colors">
            Pengguna: {counts.users}
          </Link>
          <Link href="/admin/imagekit" className="hover:text-primary-600 transition-colors">
            ImageKit: {counts.imagekit}
          </Link>
          <Link href="/admin/pusher" className="hover:text-primary-600 transition-colors">
            Pusher: {counts.pusher}
          </Link>
          <Link href="/admin/mongodb" className="hover:text-primary-600 transition-colors">
            MongoDB: {counts.mongodb}
          </Link>
          <Link href="/admin/ably" className="hover:text-primary-600 transition-colors">
            Ably: {counts.ably}
          </Link>
        </div>
      </div>
    </footer>
  );
}

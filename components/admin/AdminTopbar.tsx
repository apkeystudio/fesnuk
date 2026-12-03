'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Download, Menu, Plus, Search } from 'lucide-react';

interface AdminTopbarProps {
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onExportCsv: () => void;
  onNotifyToast: (msg: string) => void;
}

export default function AdminTopbar({
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onExportCsv,
  onNotifyToast,
}: AdminTopbarProps) {
  const pathname = usePathname();
  const newDataHref = pathname.startsWith('/admin/pusher')
    ? '/admin/pusher/create'
    : pathname.startsWith('/admin/imagekit')
    ? '/admin/imagekit/create'
    : pathname.startsWith('/admin/mongodb')
    ? '/admin/mongodb/create'
    : pathname.startsWith('/admin/ably')
    ? '/admin/ably/create'
    : '/admin/user';

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-64 h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 z-30 px-4 sm:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 focus:outline-none cursor-pointer"
          aria-label="Buka menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search Input */}
        <div className="relative hidden sm:block w-64 md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari transaksi atau pelanggan..."
            className="w-full pl-10 pr-4 py-2 bg-slate-100/80 border border-transparent focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl text-sm transition-all outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onNotifyToast('Tidak ada notifikasi baru')}
          className="relative p-2.5 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          title="Notifikasi"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors shadow-2xs cursor-pointer"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span>Ekspor</span>
        </button>

        <Link
          href={newDataHref}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm shadow-primary-600/20"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Data Baru</span>
        </Link>
      </div>
    </header>
  );
}

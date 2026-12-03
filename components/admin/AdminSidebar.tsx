'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronsUpDown,
  Database,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Radio,
  RadioTower,
  Users,
  X,
} from 'lucide-react';

interface AdminSidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  counts: {
    users: number;
    imagekit: number;
    pusher: number;
    mongodb: number;
    ably: number;
  };
  adminUser: {
    name: string;
    email: string;
    avatar: string;
  } | null;
  onNotifyToast: (msg: string) => void;
}

export default function AdminSidebar({
  isOpenMobile,
  onCloseMobile,
  counts,
  adminUser,
  onNotifyToast,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const mainNav = [
    {
      href: '/admin/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      href: '/admin/user',
      label: 'Pengguna',
      icon: Users,
      badge: counts.users,
    },
    {
      href: '/admin/imagekit',
      label: 'ImageKit API',
      icon: ImageIcon,
      badge: counts.imagekit,
    },
    {
      href: '/admin/pusher',
      label: 'Pusher Data',
      icon: Radio,
      badge: counts.pusher,
    },
    {
      href: '/admin/mongodb',
      label: 'MongoDB Server',
      icon: Database,
      badge: counts.mongodb,
    },
    {
      href: '/admin/ably',
      label: 'Ably API',
      icon: RadioTower,
      badge: counts.ably,
    },
  ];

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 lg:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/80 transform lg:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col shrink-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Logo */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-100">
          <Link
            href="/admin/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white shadow-sm shadow-primary-600/20">
              <Layers className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              Nexus<span className="text-primary-600">.</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Links */}
        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          <p className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Menu Utama
          </p>

          {mainNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' &&
                pathname.startsWith(item.href) &&
                !pathname.endsWith('/create'));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      isActive
                        ? 'bg-primary-100 text-primary-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Profil User di Bawah Sidebar */}
        <div className="p-4 border-t border-slate-100">
          <div
            onClick={() => onNotifyToast('Membuka profil admin...')}
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {adminUser ? (
              <img
                src={adminUser.avatar}
                alt={adminUser.name}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-semibold border border-slate-200 shrink-0">
                AD
              </span>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {adminUser ? adminUser.name : 'Andi Pratama'}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {adminUser ? adminUser.email : 'admin@nexus.id'}
              </p>
            </div>
            <ChevronsUpDown className="w-4 h-4 text-slate-400" />
          </div>
        </div>
      </aside>
    </>
  );
}

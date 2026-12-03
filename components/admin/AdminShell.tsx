'use client';

import React, { createContext, useContext, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import AdminFooter from './AdminFooter';

interface AdminUiContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  showToast: (msg: string) => void;
}

const AdminUiContext = createContext<AdminUiContextValue>({
  searchQuery: '',
  setSearchQuery: () => {},
  showToast: () => {},
});

export function useAdminUi() {
  return useContext(AdminUiContext);
}

interface AdminShellProps {
  children: React.ReactNode;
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
}

export default function AdminShell({
  children,
  counts,
  adminUser,
}: AdminShellProps) {
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToastMsg(null), 3000);
  };

  const handleExportCsv = () => {
    const csv = [
      'table,count',
      `users,${counts.users}`,
      `imagekit_api,${counts.imagekit}`,
      `pusher_data,${counts.pusher}`,
      `mongodb_server,${counts.mongodb}`,
      `ably_api,${counts.ably}`,
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'laporan_database_nexus.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Mengunduh laporan_database_nexus.csv...');
  };

  return (
    <AdminUiContext.Provider value={{ searchQuery, setSearchQuery, showToast }}>
      {/* Notifikasi Toast */}
      <div
        className={`fixed bottom-16 right-5 z-50 transform transition-all duration-300 pointer-events-none ${
          toastMsg ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'
        }`}
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      </div>

      <div className="flex min-h-screen">
        <AdminSidebar
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          counts={counts}
          adminUser={adminUser}
          onNotifyToast={showToast}
        />

        {/* Physical spacer matching fixed w-64 sidebar on desktop */}
        <div className="hidden lg:block w-64 shrink-0" aria-hidden="true" />

        <div className="flex-1 flex flex-col min-w-0 min-h-screen pt-16 pb-16">
          <AdminTopbar
            onOpenMobileMenu={() => setIsOpenMobile(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onExportCsv={handleExportCsv}
            onNotifyToast={showToast}
          />

          <main className="flex-1 p-4 sm:p-8 w-full space-y-6">
            {children}
          </main>

          <AdminFooter counts={counts} />
        </div>
      </div>
    </AdminUiContext.Provider>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAdminUi } from './AdminShell';

export interface MongodbRecord {
  id: number;
  name: string;
  url_mongodb: string;
  create_at: string;
  update_at: string;
}

interface MongodbManagerProps {
  initialItems: MongodbRecord[];
}

function maskMongoUrl(url: string): string {
  return url.replace(/:([^:@/]+)@/, ':••••••••@');
}

function formatDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '-';
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MongodbManager({ initialItems }: MongodbManagerProps) {
  const router = useRouter();
  const { searchQuery, showToast } = useAdminUi();
  const [items, setItems] = useState<MongodbRecord[]>(initialItems);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let active = true;
    fetch('/api/admin/mongodb', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: MongodbRecord[] } | null) => {
        if (active && Array.isArray(data?.items)) {
          setItems(data.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.url_mongodb.toLowerCase().includes(q)
  );

  const handleDelete = async (item: MongodbRecord) => {
    if (!confirm(`Hapus server MongoDB "${item.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/mongodb/${item.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== item.id));
        showToast(`"${item.name}" dihapus`);
        router.refresh();
      } else {
        showToast('Gagal menghapus server MongoDB');
      }
    } catch {
      showToast('Terjadi kesalahan jaringan');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            MongoDB Server
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola koneksi server MongoDB pada tabel{' '}
            <code className="font-mono text-primary-600">mongodb_server</code>.
          </p>
        </div>

        <Link
          href="/admin/mongodb/create"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium shadow-sm shadow-primary-600/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah MongoDB</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">Nama</th>
                <th className="py-3.5 px-6">URL MongoDB</th>
                <th className="py-3.5 px-6">Dibuat</th>
                <th className="py-3.5 px-6">Diperbarui</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Belum ada server MongoDB di database.{' '}
                    <Link
                      href="/admin/mongodb/create"
                      className="text-primary-600 font-medium hover:underline"
                    >
                      Tambah sekarang
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const revealed = Boolean(revealedIds[item.id]);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-4 px-6 font-medium text-slate-900">
                        #{item.id}
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-700 max-w-xs">
                        <div className="flex items-center gap-2">
                          <span className="truncate">
                            {revealed
                              ? item.url_mongodb
                              : maskMongoUrl(item.url_mongodb)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            className="text-slate-400 hover:text-primary-600 cursor-pointer shrink-0"
                            title={revealed ? 'Sembunyikan' : 'Tampilkan'}
                          >
                            {revealed ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(item.create_at)}
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(item.update_at)}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          href={`/admin/mongodb/edit/${item.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

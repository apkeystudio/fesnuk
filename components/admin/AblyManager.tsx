'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAdminUi } from './AdminShell';

export interface AblyRecord {
  id: number;
  name: string;
  key: string;
  create_at: string;
  update_at: string;
}

interface AblyManagerProps {
  initialItems: AblyRecord[];
}

export default function AblyManager({ initialItems }: AblyManagerProps) {
  const router = useRouter();
  const { searchQuery, showToast } = useAdminUi();
  const [items, setItems] = useState(initialItems);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const query = searchQuery.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.key.toLowerCase().includes(query)
  );

  const handleDelete = async (item: AblyRecord) => {
    if (!confirm(`Hapus konfigurasi Ably "${item.name}"?`)) return;
    setError(null);

    try {
      const response = await fetch(`/api/admin/ably/${item.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error || 'Gagal menghapus konfigurasi Ably.');
        return;
      }

      setItems((current) => current.filter((record) => record.id !== item.id));
      showToast(`"${item.name}" dihapus`);
      router.refresh();
    } catch {
      setError('Terjadi kesalahan jaringan saat menghapus konfigurasi Ably.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Ably API
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola konfigurasi Ably pada tabel{' '}
            <code className="font-mono text-primary-600">ably_api</code>.
          </p>
        </div>

        <Link
          href="/admin/ably/create"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium shadow-sm shadow-primary-600/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Ably</span>
        </Link>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">Nama</th>
                <th className="py-3.5 px-6">Ably API Key</th>
                <th className="py-3.5 px-6">Dibuat</th>
                <th className="py-3.5 px-6">Diperbarui</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    {query
                      ? 'Tidak ada konfigurasi Ably yang cocok.'
                      : 'Belum ada konfigurasi Ably di database.'}{' '}
                    {!query && (
                      <Link
                        href="/admin/ably/create"
                        className="text-primary-600 font-medium hover:underline"
                      >
                        Tambah sekarang
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const revealed = Boolean(revealedIds[item.id]);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-medium text-slate-900">
                        #{item.id}
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <span>{revealed ? item.key : '••••••••••••••••'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((current) => ({
                                ...current,
                                [item.id]: !current[item.id],
                              }))
                            }
                            className="text-slate-400 hover:text-primary-600 cursor-pointer"
                            title={revealed ? 'Sembunyikan' : 'Tampilkan'}
                            aria-label={revealed ? 'Sembunyikan API key' : 'Tampilkan API key'}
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
                        {new Date(item.create_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(item.update_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          href={`/admin/ably/edit/${item.id}`}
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

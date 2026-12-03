'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAdminUi } from './AdminShell';

export interface PusherRecord {
  id: number;
  name: string;
  app_id: string;
  key: string;
  secret: string;
  cluster: string;
  create_at: string;
  update_at: string;
}

interface PusherManagerProps {
  initialItems: PusherRecord[];
}

export default function PusherManager({ initialItems }: PusherManagerProps) {
  const router = useRouter();
  const { searchQuery, showToast } = useAdminUi();
  const [items, setItems] = useState<PusherRecord[]>(initialItems);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/pusher', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: PusherRecord[] } | null) => {
        if (active && Array.isArray(data?.items)) {
          setItems(data.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<PusherRecord | null>(null);

  const [name, setName] = useState('');
  const [appId, setAppId] = useState('');
  const [key, setKey] = useState('');
  const [secret, setSecret] = useState('');
  const [cluster, setCluster] = useState('ap1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.app_id.toLowerCase().includes(q) ||
      item.cluster.toLowerCase().includes(q)
  );

  const openEdit = (item: PusherRecord) => {
    setError(null);
    setEditing(item);
    setName(item.name);
    setAppId(item.app_id);
    setKey(item.key);
    setSecret(item.secret);
    setCluster(item.cluster);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const endpoint = editing
        ? `/api/admin/pusher/${editing.id}`
        : '/api/admin/pusher';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          app_id: appId,
          key,
          secret,
          cluster,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan konfigurasi Pusher.');
      } else {
        if (editing) {
          setItems((prev) =>
            prev.map((it) => (it.id === editing.id ? data.item : it))
          );
          showToast('Konfigurasi Pusher diperbarui');
        } else {
          setItems((prev) => [data.item, ...prev]);
          showToast('Konfigurasi Pusher ditambahkan');
        }
        setShowModal(false);
        router.refresh();
      }
    } catch {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: PusherRecord) => {
    if (!confirm(`Hapus konfigurasi Pusher "${item.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/pusher/${item.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== item.id));
        showToast(`"${item.name}" dihapus`);
        router.refresh();
      }
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pusher Data
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola App ID, key, secret, dan cluster pada tabel{' '}
            <code className="font-mono text-primary-600">pusher_data</code>.
          </p>
        </div>

        <Link
          href="/admin/pusher/create"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium shadow-sm shadow-primary-600/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pusher</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">Nama</th>
                <th className="py-3.5 px-6">App ID</th>
                <th className="py-3.5 px-6">Key</th>
                <th className="py-3.5 px-6">Secret</th>
                <th className="py-3.5 px-6">Cluster</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Belum ada konfigurasi Pusher di database.{' '}
                    <Link
                      href="/admin/pusher/create"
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
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-medium text-slate-900">
                        #{item.id}
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-700">
                        {item.app_id}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-600">
                        {item.key}
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <span>{revealed ? item.secret : '••••••••••••••••'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            className="text-slate-400 hover:text-primary-600 cursor-pointer"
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
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 font-mono text-xs font-medium">
                          {item.cluster}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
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

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-base text-slate-900">
                {editing ? `Edit Pusher #${editing.id}` : 'Tambah Pusher'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    App ID
                  </label>
                  <input
                    required
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Cluster
                  </label>
                  <input
                    required
                    value={cluster}
                    onChange={(e) => setCluster(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Key
                </label>
                <input
                  required
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Secret
                </label>
                <input
                  required
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
                />
              </div>
            </div>
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

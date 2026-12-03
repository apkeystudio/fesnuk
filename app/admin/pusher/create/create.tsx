'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Radio, Save } from 'lucide-react';
import { useAdminUi } from '@/components/admin/AdminShell';

export default function PusherCreateForm() {
  const router = useRouter();
  const { showToast } = useAdminUi();
  const [name, setName] = useState('');
  const [appId, setAppId] = useState('');
  const [key, setKey] = useState('');
  const [secret, setSecret] = useState('');
  const [cluster, setCluster] = useState('ap1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/pusher', {
        method: 'POST',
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
        showToast('Konfigurasi Pusher disimpan ke PostgreSQL');
        router.push('/admin/pusher');
        router.refresh();
      }
    } catch {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-4">
        <Link
          href="/admin/pusher"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-primary-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Pusher</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/70 rounded-2xl shadow-2xs overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
            <Radio className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Tambah Konfigurasi Pusher
            </h2>
            <p className="text-xs text-slate-500">
              Simpan kredensial baru ke tabel <code className="font-mono">pusher_data</code>
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Konfigurasi
            </label>
            <input
              required
              placeholder="cth. Fesnuk Chat Realtime"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                App ID
              </label>
              <input
                required
                placeholder="1900001"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Cluster
              </label>
              <input
                required
                placeholder="ap1"
                value={cluster}
                onChange={(e) => setCluster(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              App Key
            </label>
            <input
              required
              placeholder="Pusher key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              App Secret
            </label>
            <input
              required
              placeholder="Pusher secret"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-2.5">
          <Link
            href="/admin/pusher"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium shadow-sm shadow-primary-600/20 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{busy ? 'Menyimpan...' : 'Simpan Pusher'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

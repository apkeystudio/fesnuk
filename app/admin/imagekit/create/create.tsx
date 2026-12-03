'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Image as ImageIcon, Save } from 'lucide-react';
import { useAdminUi } from '@/components/admin/AdminShell';

export default function ImagekitCreateForm() {
  const router = useRouter();
  const { showToast } = useAdminUi();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/imagekit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          url,
          public_key: publicKey,
          private_key: privateKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan konfigurasi ImageKit.');
      } else {
        showToast('Konfigurasi ImageKit disimpan ke PostgreSQL');
        router.push('/admin/imagekit');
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
          href="/admin/imagekit"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-primary-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar ImageKit</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/70 rounded-2xl shadow-2xs overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
            <ImageIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Tambah Konfigurasi ImageKit
            </h2>
            <p className="text-xs text-slate-500">
              Simpan kredensial baru ke tabel <code className="font-mono">imagekit_api</code>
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
              placeholder="cth. Primary Fesnuk CDN"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              URL Endpoint
            </label>
            <input
              required
              placeholder="https://ik.imagekit.io/your_id"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Public Key
            </label>
            <input
              required
              placeholder="public_..."
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Private Key
            </label>
            <input
              required
              placeholder="private_..."
              value={privateKey}
              onChange={(e) => setPrivateKey(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:bg-white focus:border-primary-500 outline-none"
            />
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-2.5">
          <Link
            href="/admin/imagekit"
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
            <span>{busy ? 'Menyimpan...' : 'Simpan ImageKit'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

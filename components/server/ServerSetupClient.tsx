'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';

type CloudinaryItem = { id: number; cloud_name: string; api_key: string; api_secret: string; api_environment_variable: string; create_at: string; update_at: string };
type ImagekitItem = { id: number; name: string; url_imagekit: string; public_key: string; secret_key: string; create_at: string; update_at: string };
type Provider = 'cloudinary' | 'imagekit';

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function ServerSetupClient({ currentUser, initialCloudinary, initialImagekit }: { currentUser: { name: string; avatar: string }; initialCloudinary: CloudinaryItem[]; initialImagekit: ImagekitItem[] }) {
  const [provider, setProvider] = useState<Provider>('cloudinary');
  const [cloudinary, setCloudinary] = useState(initialCloudinary);
  const [imagekit, setImagekit] = useState(initialImagekit);
  const [form, setForm] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const items = provider === 'cloudinary' ? cloudinary : imagekit;

  const resetForm = () => { setForm({}); setEditingId(null); };
  const update = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const edit = (item: CloudinaryItem | ImagekitItem) => {
    setEditingId(item.id);
    setForm(provider === 'cloudinary'
      ? { cloud_name: (item as CloudinaryItem).cloud_name, api_key: (item as CloudinaryItem).api_key, api_secret: (item as CloudinaryItem).api_secret, api_environment_variable: (item as CloudinaryItem).api_environment_variable }
      : { name: (item as ImagekitItem).name, url_imagekit: (item as ImagekitItem).url_imagekit, public_key: (item as ImagekitItem).public_key, secret_key: (item as ImagekitItem).secret_key });
  };

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setMessage('');
    const response = await fetch(`/api/server/${provider}`, { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, ...(editingId ? { id: editingId } : {}) }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) { setMessage(payload.error || 'Gagal menyimpan konfigurasi.'); setSaving(false); return; }
    const refreshed = await fetch(`/api/server/${provider}`, { cache: 'no-store' }).then((res) => res.json());
    if (provider === 'cloudinary') setCloudinary(refreshed.items || []); else setImagekit(refreshed.items || []);
    resetForm(); setMessage('Konfigurasi berhasil disimpan.'); setSaving(false);
  }

  async function remove(id: number) {
    if (!window.confirm('Hapus konfigurasi ini?')) return;
    const response = await fetch(`/api/server/${provider}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (!response.ok) return;
    if (provider === 'cloudinary') setCloudinary((prev) => prev.filter((item) => item.id !== id)); else setImagekit((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) resetForm(); setMessage('Konfigurasi dihapus.');
  }

  return (
    <main className="min-h-screen bg-[#e9ebee] px-4 py-6 text-[#1d2129] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex items-center justify-between rounded-2xl bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-[#4267b2] text-lg font-bold text-white">f</div><div><Link href="/feed" className="text-xs font-semibold text-[#4267b2]">Kembali ke Beranda</Link><h1 className="text-xl font-bold">Setup Server</h1></div></div>
          <div className="hidden items-center gap-2 text-sm font-semibold text-slate-600 sm:flex">{currentUser.name}{currentUser.avatar && <img src={currentUser.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />}</div>
        </header>
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-2xl bg-white p-3 shadow-sm"><p className="px-3 pb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Layanan media</p><ProviderButton active={provider === 'cloudinary'} onClick={() => { setProvider('cloudinary'); resetForm(); }}>Cloudinary API</ProviderButton><ProviderButton active={provider === 'imagekit'} onClick={() => { setProvider('imagekit'); resetForm(); }}>ImageKit User API</ProviderButton></aside>
          <section className="space-y-5">
            <div className="rounded-2xl bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold">{provider === 'cloudinary' ? 'Cloudinary API' : 'ImageKit User API'}</h2><p className="mt-1 text-sm text-slate-500">Data tersimpan untuk akun Anda di PostgreSQL.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Database aktif</span></div>
              <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
                {provider === 'cloudinary' ? <><Field label="Cloud name" value={form.cloud_name || ''} onChange={(v) => update('cloud_name', v)} /><Field label="API key" value={form.api_key || ''} onChange={(v) => update('api_key', v)} /><Field label="API secret" type="password" value={form.api_secret || ''} onChange={(v) => update('api_secret', v)} /><Field label="API environment variable" value={form.api_environment_variable || ''} onChange={(v) => update('api_environment_variable', v)} /></> : <><Field label="Nama" value={form.name || ''} onChange={(v) => update('name', v)} /><Field label="URL ImageKit" value={form.url_imagekit || ''} onChange={(v) => update('url_imagekit', v)} /><Field label="Public key" value={form.public_key || ''} onChange={(v) => update('public_key', v)} /><Field label="Secret key" type="password" value={form.secret_key || ''} onChange={(v) => update('secret_key', v)} /></>}
                <div className="flex gap-2 sm:col-span-2"><button disabled={saving} className="rounded-xl bg-[#4267b2] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#365899] disabled:opacity-60">{saving ? 'Menyimpan...' : editingId ? 'Update konfigurasi' : 'Simpan konfigurasi'}</button>{editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Batal</button>}</div>
              </form>
              {message && <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>}
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm"><h3 className="mb-3 text-base font-bold">Konfigurasi tersimpan ({items.length})</h3>{items.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Belum ada konfigurasi untuk akun ini.</p> : <div className="space-y-3">{items.map((item) => <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold">{provider === 'cloudinary' ? (item as CloudinaryItem).cloud_name : (item as ImagekitItem).name}</p><p className="text-xs text-slate-500">Diperbarui {new Date(item.update_at).toLocaleString('id-ID')}</p></div><div className="flex gap-2"><button onClick={() => edit(item)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Edit</button><button onClick={() => remove(item.id)} className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600">Hapus</button></div></div>)}</div>}</div>
          </section>
        </div>
      </div>
    </main>
  );
}

function ProviderButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) { return <button onClick={onClick} className={`w-full rounded-xl px-3 py-3 text-left text-sm font-semibold ${active ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50'}`}>{children}</button>; }
function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label className="text-sm font-semibold text-slate-700">{label}<input required type={type} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} /></label>; }

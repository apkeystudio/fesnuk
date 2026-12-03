'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useAdminUi } from './AdminShell';

export interface AdminUserRecord {
  id: number;
  uuid: string;
  username: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  birth_day: string;
  gender: 'male' | 'female';
  create_at: string;
  profile: {
    profile_picture: string | null;
    bio: string | null;
    current_city: string | null;
    workplace: string | null;
    education: string | null;
  } | null;
}

interface UsersManagerProps {
  initialUsers: AdminUserRecord[];
}

export default function UsersManager({ initialUsers }: UsersManagerProps) {
  const router = useRouter();
  const { searchQuery: globalSearch, showToast } = useAdminUi();
  const [users, setUsers] = useState<AdminUserRecord[]>(initialUsers);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { users?: AdminUserRecord[] } | null) => {
        if (active && Array.isArray(data?.users)) {
          setUsers(data.users);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [localSearch, setLocalSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [birthDay, setBirthDay] = useState('1999-01-01');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');

  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editGender, setEditGender] = useState<'male' | 'female'>('male');
  const [editCity, setEditCity] = useState('');
  const [editWorkplace, setEditWorkplace] = useState('');
  const [editBio, setEditBio] = useState('');

  const effectiveSearch = (localSearch || globalSearch).trim().toLowerCase();
  const filtered = users.filter((u) => {
    const matchesSearch =
      !effectiveSearch ||
      u.first_name.toLowerCase().includes(effectiveSearch) ||
      u.last_name.toLowerCase().includes(effectiveSearch) ||
      u.email.toLowerCase().includes(effectiveSearch) ||
      u.username.toLowerCase().includes(effectiveSearch) ||
      u.phone.toLowerCase().includes(effectiveSearch);
    const matchesGender = genderFilter === 'all' || u.gender === genderFilter;
    return matchesSearch && matchesGender;
  });

  const openEdit = (u: AdminUserRecord) => {
    setError(null);
    setEditingUser(u);
    setEditFirst(u.first_name);
    setEditLast(u.last_name);
    setEditPhone(u.phone);
    setEditGender(u.gender);
    setEditCity(u.profile?.current_city || '');
    setEditWorkplace(u.profile?.workplace || '');
    setEditBio(u.profile?.bio || '');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          username,
          email,
          phone,
          password,
          gender,
          birth_day: birthDay,
          current_city: city,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal membuat user.');
      } else {
        setUsers((prev) => [data.user, ...prev]);
        setShowAddModal(false);
        setFirstName('');
        setLastName('');
        setUsername('');
        setEmail('');
        setPhone('');
        setPassword('');
        setCity('');
        setBio('');
        showToast('Pengguna baru berhasil ditambahkan');
        router.refresh();
      }
    } catch {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.uuid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: editFirst,
          last_name: editLast,
          phone: editPhone,
          gender: editGender,
          current_city: editCity,
          workplace: editWorkplace,
          bio: editBio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memperbarui user.');
      } else {
        setUsers((prev) =>
          prev.map((u) => (u.uuid === editingUser.uuid ? data.user : u))
        );
        setEditingUser(null);
        showToast('Data pengguna berhasil diperbarui');
        router.refresh();
      }
    } catch {
      setError('Terjadi kesalahan jaringan.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (u: AdminUserRecord) => {
    if (!confirm(`Hapus pengguna ${u.first_name} ${u.last_name} (${u.email})?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/users/${u.uuid}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((item) => item.uuid !== u.uuid));
        showToast(`Pengguna ${u.first_name} dihapus`);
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
            Manajemen Pengguna
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola akun pengguna dan profil dari PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium shadow-sm shadow-primary-600/20 cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter nama, username, email..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-100/80 border border-transparent focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl text-sm outline-none transition-all"
          />
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl self-start">
          {(['all', 'male', 'female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer transition-colors ${
                genderFilter === g
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g === 'all' ? 'Semua' : g}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Pengguna</th>
                <th className="py-3.5 px-6">Username</th>
                <th className="py-3.5 px-6">Kontak</th>
                <th className="py-3.5 px-6">Gender</th>
                <th className="py-3.5 px-6">Kota &amp; Bio</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Tidak ada data pengguna yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.uuid} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {u.profile?.profile_picture ? (
                          <img
                            src={u.profile.profile_picture}
                            alt={u.first_name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-primary-50 text-primary-700 font-semibold text-xs flex items-center justify-center shrink-0">
                            {u.first_name[0]}
                            {u.last_name[0]}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900">
                            {u.first_name} {u.last_name}
                          </p>
                          <p className="text-xs text-slate-400">#USR-{u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-primary-600 font-medium">
                      @{u.username}
                    </td>
                    <td className="py-4 px-6">
                      <p className="text-slate-800">{u.email}</p>
                      <p className="text-xs text-slate-400">{u.phone}</p>
                    </td>
                    <td className="py-4 px-6">
                      {u.gender === 'female' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Female
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Male
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 max-w-[220px]">
                      <p className="text-slate-700 truncate">
                        {u.profile?.current_city || '—'}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {u.profile?.bio || 'Belum ada bio'}
                      </p>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-base text-slate-900">
                Tambah Pengguna Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm max-h-[75vh] overflow-y-auto">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Nama depan"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
                <input
                  required
                  placeholder="Nama belakang"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
              </div>
              <input
                required
                placeholder="Username (cth. budi.santoso)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <input
                placeholder="Nomor HP"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <input
                required
                type="password"
                placeholder="Password (min 6 karakter)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <input
                placeholder="Kota saat ini (opsional)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <textarea
                rows={2}
                placeholder="Bio (opsional)"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
            </div>
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Menyimpan...' : 'Simpan Pengguna'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-base text-slate-900 truncate">
                Edit · {editingUser.email}
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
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
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Nama depan"
                  value={editFirst}
                  onChange={(e) => setEditFirst(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
                <input
                  required
                  placeholder="Nama belakang"
                  value={editLast}
                  onChange={(e) => setEditLast(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Nomor HP"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                />
                <select
                  value={editGender}
                  onChange={(e) =>
                    setEditGender(e.target.value as 'male' | 'female')
                  }
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <input
                placeholder="Kota"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <input
                placeholder="Pekerjaan"
                value={editWorkplace}
                onChange={(e) => setEditWorkplace(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
              <textarea
                rows={2}
                placeholder="Bio"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-primary-500 outline-none"
              />
            </div>
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

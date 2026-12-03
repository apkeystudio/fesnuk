'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Chart from 'chart.js/auto';
import {
  Activity,
  ArrowUpRight,
  Image as ImageIcon,
  MoreHorizontal,
  Radio,
  Users,
  Wallet,
} from 'lucide-react';
import { useAdminUi } from './AdminShell';

export interface DashboardUserRow {
  id: number;
  uuid: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  phone: string;
  gender: 'male' | 'female';
  create_at: string;
  avatar: string | null;
}

export interface ChartSeries {
  labels: string[];
  actual: number[];
  target: number[];
}

interface DashboardClientProps {
  counts: {
    totalUsers: number;
    maleUsers: number;
    femaleUsers: number;
    totalProfiles: number;
    totalImagekit: number;
    totalPusher: number;
  };
  chartSets: {
    '7d': ChartSeries;
    '30d': ChartSeries;
    '1y': ChartSeries;
  };
  recentUsers: DashboardUserRow[];
}

export default function DashboardClient({
  counts,
  chartSets,
  recentUsers,
}: DashboardClientProps) {
  const { searchQuery, showToast } = useAdminUi();
  const [period, setPeriod] = useState<'7d' | '30d' | '1y'>('7d');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, 'rgba(79, 70, 229, 0.16)');
    gradient.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

    const dataset = chartSets[period];

    chartInstanceRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dataset.labels,
        datasets: [
          {
            label: 'Pengguna Terdaftar',
            data: dataset.actual,
            borderColor: '#4f46e5',
            backgroundColor: gradient,
            borderWidth: 2.5,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#4f46e5',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: 'Target',
            data: dataset.target,
            borderColor: '#cbd5e1',
            borderWidth: 2,
            borderDash: [5, 5],
            tension: 0.4,
            fill: false,
            pointRadius: 0,
            pointHoverRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 12,
            cornerRadius: 10,
            titleFont: { family: 'Inter', size: 12 },
            bodyFont: { family: 'Inter', size: 13 },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Inter', size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            border: { display: false },
            ticks: {
              precision: 0,
              color: '#94a3b8',
              font: { family: 'Inter', size: 12 },
            },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [chartSets, period]);

  const malePct =
    counts.totalUsers > 0
      ? Math.round((counts.maleUsers / counts.totalUsers) * 100)
      : 0;
  const femalePct = counts.totalUsers > 0 ? 100 - malePct : 0;
  const profilePct =
    counts.totalUsers > 0
      ? Math.min(100, Math.round((counts.totalProfiles / counts.totalUsers) * 100))
      : 0;
  const apiTotal = counts.totalImagekit + counts.totalPusher;
  const apiPct = Math.min(100, apiTotal * 25);
  const totalRecords =
    counts.totalUsers +
    counts.totalProfiles +
    counts.totalImagekit +
    counts.totalPusher;

  const filteredUsers = recentUsers.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.first_name.toLowerCase().includes(q) ||
      u.last_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      String(u.id).includes(q);
    const matchesGender = genderFilter === 'all' || u.gender === genderFilter;
    return matchesSearch && matchesGender;
  });

  return (
    <>
      {/* Page Title & Filter Periode */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Ringkasan Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau performa platform dan aktivitas database terbaru hari ini.
          </p>
        </div>
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200/80 shadow-2xs self-start">
          {(
            [
              ['7d', '7 Hari'],
              ['30d', '30 Hari'],
              ['1y', '1 Tahun'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                period === key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Kartu Statistik (4 Kolom) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Card 1 */}
        <Link
          href="/admin/user"
          className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-2xs hover:border-slate-300/80 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Pengguna
            </span>
            <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              {counts.totalUsers}
            </h2>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <ArrowUpRight className="w-3 h-3" /> Live
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {counts.maleUsers} pria · {counts.femaleUsers} wanita
          </p>
        </Link>

        {/* Card 2 */}
        <Link
          href="/admin/user"
          className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-2xs hover:border-slate-300/80 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Profil Tersinkron
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              {counts.totalProfiles}
            </h2>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <ArrowUpRight className="w-3 h-3" /> {profilePct}%
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Data tabel UserProfile PostgreSQL
          </p>
        </Link>

        {/* Card 3 */}
        <Link
          href="/admin/imagekit"
          className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-2xs hover:border-slate-300/80 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              ImageKit API
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              {counts.totalImagekit}
            </h2>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              CDN
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Kredensial pada tabel imagekit_api
          </p>
        </Link>

        {/* Card 4 */}
        <Link
          href="/admin/pusher"
          className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-2xs hover:border-slate-300/80 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Pusher Channels
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold text-slate-900">
              {counts.totalPusher}
            </h2>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <Radio className="w-3 h-3" /> Socket
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Konfigurasi pada tabel pusher_data
          </p>
        </Link>
      </div>

      {/* Bagian Tengah: Grafik Utama & Distribusi Database */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grafik Pertumbuhan (2 Kolom) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/70 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Statistik Pengguna Terdaftar
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan jumlah registrasi real PostgreSQL dan target
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-600" /> Pendaftaran
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Target
              </span>
            </div>
          </div>
          <div className="relative flex-1 min-h-[260px] w-full">
            <canvas ref={canvasRef} />
          </div>
        </div>

        {/* Distribusi Data Database (1 Kolom) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Distribusi Database
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Komposisi data tabel PostgreSQL
                </p>
              </div>
              <Link
                href="/admin/user"
                className="text-xs font-medium text-primary-600 hover:text-primary-700"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">Pengguna Pria</span>
                  <span className="font-semibold text-slate-900">{malePct}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-primary-600 h-full rounded-full"
                    style={{ width: `${malePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">Pengguna Wanita</span>
                  <span className="font-semibold text-slate-900">{femalePct}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-sky-500 h-full rounded-full"
                    style={{ width: `${femalePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">Profil Tersinkron</span>
                  <span className="font-semibold text-slate-900">{profilePct}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{ width: `${profilePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">Integrasi API</span>
                  <span className="font-semibold text-slate-900">{apiTotal} item</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full"
                    style={{ width: `${apiPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Total record tersimpan</span>
            <span className="font-semibold text-slate-900 text-sm">
              {totalRecords} Baris
            </span>
          </div>
        </div>
      </div>

      {/* Tabel Pengguna Terbaru */}
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Pengguna Terbaru
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar akun terdaftar secara real-time dari PostgreSQL
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={genderFilter}
              onChange={(e) =>
                setGenderFilter(e.target.value as 'all' | 'male' | 'female')
              }
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-xl px-3 py-2 outline-none focus:border-primary-500"
            >
              <option value="all">Semua Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID Pengguna</th>
                <th className="py-3.5 px-6">Pengguna</th>
                <th className="py-3.5 px-6">Tanggal</th>
                <th className="py-3.5 px-6">Username</th>
                <th className="py-3.5 px-6">Gender</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">
                    Tidak ada data pengguna yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.uuid} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-medium text-slate-900">
                      #USR-{u.id}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {u.avatar ? (
                          <img
                            src={u.avatar}
                            alt={u.first_name}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-semibold text-xs flex items-center justify-center shrink-0">
                            {u.first_name[0]}
                            {u.last_name[0]}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900">
                            {u.first_name} {u.last_name}
                          </p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-500">
                      {new Date(u.create_at).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      @{u.username}
                    </td>
                    <td className="py-4 px-6">
                      {u.gender === 'male' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Male
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Female
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          showToast(`Detail pengguna #USR-${u.id}: ${u.email}`)
                        }
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="Lihat Detail"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

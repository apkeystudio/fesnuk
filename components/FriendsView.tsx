'use client';

import React, { useState } from 'react';
import {
  Check,
  Clock,
  MessageCircle,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendsOverviewPayload } from '@/lib/types';

interface FriendsViewProps {
  friendsData: FriendsOverviewPayload;
  busyUserId: string | null;
  onAddFriend: (targetUserId: string) => void;
  onConfirmRequest: (friendshipIdOrUserId: string, isTargetId?: boolean) => void;
  onRemoveConnection: (friendshipIdOrUserId: string, isTargetId?: boolean) => void;
  onViewProfile: (userId: string) => void;
  onOpenChat: (userId: string) => void;
}

type FriendsTab = 'requests' | 'all' | 'suggestions' | 'mutual';

export default function FriendsView({
  friendsData,
  busyUserId,
  onAddFriend,
  onConfirmRequest,
  onRemoveConnection,
  onViewProfile,
  onOpenChat,
}: FriendsViewProps) {
  const [tab, setTab] = useState<FriendsTab>(
    friendsData.incomingRequests.length > 0 ? 'requests' : 'suggestions'
  );
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filterByName = (name: string, location: string, username?: string) =>
    !q ||
    name.toLowerCase().includes(q) ||
    location.toLowerCase().includes(q) ||
    (username && username.toLowerCase().includes(q));

  const filteredFriends = friendsData.friends.filter((f) =>
    filterByName(f.user.name, f.user.location, f.user.username)
  );
  const filteredIncoming = friendsData.incomingRequests.filter((f) =>
    filterByName(f.user.name, f.user.location, f.user.username)
  );
  const filteredSent = friendsData.sentRequests.filter((f) =>
    filterByName(f.user.name, f.user.location, f.user.username)
  );
  const filteredSuggestions = friendsData.suggestions.filter((s) =>
    filterByName(s.user.name, s.user.location, s.user.username)
  );

  // Build list of everyone who shares >= 1 mutual friend with currentUser
  const mutualConnections = [
    ...friendsData.friends.map((f) => ({
      kind: 'friend' as const,
      friendshipId: f.friendshipId,
      user: f.user,
      mutualCount: f.mutualCount,
      mutualUsers: f.mutualUsers,
    })),
    ...friendsData.incomingRequests.map((f) => ({
      kind: 'incoming' as const,
      friendshipId: f.friendshipId,
      user: f.user,
      mutualCount: f.mutualCount,
      mutualUsers: f.mutualUsers,
    })),
    ...friendsData.suggestions.map((s) => ({
      kind: 'suggestion' as const,
      friendshipId: undefined,
      user: s.user,
      mutualCount: s.mutualCount,
      mutualUsers: s.mutualUsers,
    })),
  ]
    .filter((item) => item.mutualCount > 0)
    .filter((item) =>
      filterByName(item.user.name, item.user.location, item.user.username)
    )
    .sort((a, b) => b.mutualCount - a.mutualCount);

  return (
    <div className="space-y-3.5">
      {/* Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#1877f2] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-[16px] font-bold text-[#1d2129]">Pertemanan</h1>
              <p className="text-[12px] text-[#65676b]">
                Kelola permintaan pertemanan, semua teman, dan teman yang sama
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau kota..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-slate-100 border border-transparent focus:bg-white focus:border-[#1877f2] text-[12.5px] outline-none transition-all"
            />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
          {(
            [
              [
                'requests',
                `Permintaan (${friendsData.incomingRequests.length})`,
              ],
              ['all', `Semua Teman (${friendsData.friends.length})`],
              [
                'suggestions',
                `Tambah Teman (${friendsData.suggestions.length})`,
              ],
              ['mutual', `Teman yang Sama (${mutualConnections.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-all duration-150 ${
                tab === key
                  ? 'bg-[#e7f3ff] text-[#1877f2]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Permintaan Masuk & Terkirim */}
      {tab === 'requests' && (
        <div className="space-y-3.5 animate-card-enter">
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14.5px] font-bold text-[#1d2129]">
                Permintaan Pertemanan Masuk ({filteredIncoming.length})
              </h2>
            </div>

            {filteredIncoming.length === 0 ? (
              <div className="py-8 text-center text-[12.5px] text-[#65676b]">
                Tidak ada permintaan pertemanan masuk saat ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredIncoming.map((item) => {
                  const busy = busyUserId === item.user.id || busyUserId === item.friendshipId;
                  return (
                    <div
                      key={item.friendshipId}
                      className="border border-slate-200/90 rounded-xl p-3 flex flex-col justify-between gap-3 bg-white hover:shadow-xs transition-shadow"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onViewProfile(item.user.id)}
                          className="shrink-0 cursor-pointer"
                        >
                          <img
                            src={item.user.avatar}
                            alt={item.user.name}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onViewProfile(item.user.id)}
                            className="text-[13.5px] font-bold text-[#1d2129] hover:text-[#1877f2] hover:underline truncate block text-left w-full cursor-pointer"
                          >
                            {item.user.name}
                          </button>
                          <div className="text-[11.5px] text-[#65676b]">
                            {item.mutualCount} teman yang sama · {item.createdAtLabel}
                          </div>
                          {item.mutualUsers.length > 0 && (
                            <div className="mt-1 flex items-center gap-1">
                              <div className="flex -space-x-1.5">
                                {item.mutualUsers.slice(0, 3).map((m) => (
                                  <img
                                    key={m.id}
                                    src={m.avatar}
                                    alt={m.name}
                                    className="w-4 h-4 rounded-full object-cover border border-white"
                                  />
                                ))}
                              </div>
                              <span className="text-[10.5px] text-slate-500 truncate">
                                {item.mutualUsers.map((m) => m.firstName).join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onConfirmRequest(item.friendshipId)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] text-white text-[12px] font-bold cursor-pointer disabled:opacity-60 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Konfirmasi</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRemoveConnection(item.friendshipId)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Permintaan Terkirim */}
          {filteredSent.length > 0 && (
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3">
              <h2 className="text-[14px] font-bold text-[#1d2129] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-500" />
                <span>Permintaan Terkirim ({filteredSent.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredSent.map((item) => {
                  const busy = busyUserId === item.friendshipId || busyUserId === item.user.id;
                  return (
                    <div
                      key={item.friendshipId}
                      className="p-2.5 border border-slate-200/90 rounded-xl flex items-center justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(item.user.id)}
                        className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        <img
                          src={item.user.avatar}
                          alt={item.user.name}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#1d2129] truncate hover:underline">
                            {item.user.name}
                          </div>
                          <div className="text-[11px] text-[#65676b]">
                            Menunggu konfirmasi · {item.createdAtLabel}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRemoveConnection(item.friendshipId)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-[11.5px] font-semibold cursor-pointer disabled:opacity-60 shrink-0 transition-colors"
                      >
                        Batalkan
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Semua Teman */}
      {tab === 'all' && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3 animate-card-enter">
          <h2 className="text-[14.5px] font-bold text-[#1d2129]">
            Semua Teman ({filteredFriends.length})
          </h2>

          {filteredFriends.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-[13px] text-[#65676b]">
                Belum ada teman yang terhubung.
              </p>
              <button
                type="button"
                onClick={() => setTab('suggestions')}
                className="px-3.5 py-1.5 rounded-lg bg-[#1877f2] text-white text-[12px] font-bold cursor-pointer"
              >
                Cari &amp; Tambah Teman
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredFriends.map((item) => {
                const busy = busyUserId === item.friendshipId || busyUserId === item.user.id;
                return (
                  <div
                    key={item.friendshipId}
                    className="p-3 border border-slate-200/90 rounded-xl flex flex-col justify-between gap-2.5 hover:shadow-xs transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onViewProfile(item.user.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <img
                          src={item.user.avatar}
                          alt={item.user.name}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onViewProfile(item.user.id)}
                          className="text-[13.5px] font-bold text-[#1d2129] hover:text-[#1877f2] hover:underline truncate block text-left w-full cursor-pointer"
                        >
                          {item.user.name}
                        </button>
                        <div className="text-[11.5px] text-[#65676b] truncate">
                          {item.user.location}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.mutualCount} teman yang sama
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChat(item.user.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e7f3ff] hover:bg-blue-100 text-[#1877f2] text-[12px] font-bold cursor-pointer transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Pesan</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRemoveConnection(item.friendshipId)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-[12px] font-semibold cursor-pointer disabled:opacity-60 transition-colors"
                        title="Hapus Teman"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Tambah Teman (Orang yang Mungkin Anda Kenal) */}
      {tab === 'suggestions' && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3 animate-card-enter">
          <h2 className="text-[14.5px] font-bold text-[#1d2129]">
            Orang yang Mungkin Anda Kenal ({filteredSuggestions.length})
          </h2>

          {filteredSuggestions.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[#65676b]">
              Semua pengguna sudah berteman atau memiliki permintaan tertunda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredSuggestions.map((s) => {
                const busy = busyUserId === s.user.id;
                return (
                  <div
                    key={s.user.id}
                    className="border border-slate-200/90 rounded-xl p-3 flex flex-col justify-between gap-3 bg-white hover:shadow-xs transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onViewProfile(s.user.id)}
                        className="shrink-0 cursor-pointer"
                      >
                        <img
                          src={s.user.avatar}
                          alt={s.user.name}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onViewProfile(s.user.id)}
                          className="text-[13.5px] font-bold text-[#1d2129] hover:text-[#1877f2] hover:underline truncate block text-left w-full cursor-pointer"
                        >
                          {s.user.name}
                        </button>
                        <div className="text-[11.5px] text-[#65676b] truncate">
                          {s.user.location}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.mutualCount} teman yang sama
                        </div>
                        {s.mutualUsers.length > 0 && (
                          <div className="mt-1 flex items-center gap-1">
                            <div className="flex -space-x-1.5">
                              {s.mutualUsers.slice(0, 3).map((m) => (
                                <img
                                  key={m.id}
                                  src={m.avatar}
                                  alt={m.name}
                                  className="w-4 h-4 rounded-full object-cover border border-white"
                                />
                              ))}
                            </div>
                            <span className="text-[10.5px] text-slate-500 truncate">
                              {s.mutualUsers.map((m) => m.firstName).join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAddFriend(s.user.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e7f3ff] hover:bg-[#1877f2] text-[#1877f2] hover:text-white text-[12px] font-bold cursor-pointer disabled:opacity-60 transition-all"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{busy ? 'Mengirim...' : 'Tambah Teman'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Teman yang Sama (Mutual Friends) */}
      {tab === 'mutual' && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3 animate-card-enter">
          <h2 className="text-[14.5px] font-bold text-[#1d2129]">
            Teman yang Sama (Mutual Friends)
          </h2>

          {mutualConnections.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[#65676b]">
              Belum ada teman yang sama dengan pengguna lain. Tambah dan konfirmasi beberapa teman terlebih dahulu!
            </div>
          ) : (
            <div className="space-y-2.5">
              {mutualConnections.map((entry) => (
                <div
                  key={entry.user.id}
                  className="p-3 border border-slate-200/90 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-xs transition-shadow"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onViewProfile(entry.user.id)}
                      className="shrink-0 cursor-pointer"
                    >
                      <img
                        src={entry.user.avatar}
                        alt={entry.user.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                      />
                    </button>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onViewProfile(entry.user.id)}
                        className="text-[13.5px] font-bold text-[#1d2129] hover:text-[#1877f2] hover:underline truncate block text-left cursor-pointer"
                      >
                        {entry.user.name}
                      </button>
                      <div className="text-[11.5px] font-semibold text-[#1877f2]">
                        {entry.mutualCount} teman yang sama
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {entry.mutualUsers.map((mu) => (
                          <button
                            key={mu.id}
                            type="button"
                            onClick={() => onViewProfile(mu.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer transition-colors"
                          >
                            <img
                              src={mu.avatar}
                              alt={mu.name}
                              className="w-4 h-4 rounded-full object-cover"
                            />
                            <span>{mu.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5">
                    {entry.kind === 'friend' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-[11.5px] font-semibold">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Berteman</span>
                      </span>
                    )}
                    {entry.kind === 'incoming' && entry.friendshipId && (
                      <button
                        type="button"
                        onClick={() => onConfirmRequest(entry.friendshipId!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1877f2] text-white text-[11.5px] font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Konfirmasi</span>
                      </button>
                    )}
                    {entry.kind === 'suggestion' && (
                      <button
                        type="button"
                        onClick={() => onAddFriend(entry.user.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e7f3ff] hover:bg-[#1877f2] text-[#1877f2] hover:text-white text-[11.5px] font-bold cursor-pointer transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Tambah Teman</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

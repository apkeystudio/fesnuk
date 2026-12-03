'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ActiveView,
  ChatThread,
  FriendRequest,
  NotificationItem,
  User,
} from '@/lib/types';
import { FesnukSquareIcon } from './Icons';

interface TopNavbarProps {
  currentUser: User;
  users: User[];
  friendRequests: FriendRequest[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
  activeView: ActiveView;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectView: (view: ActiveView, targetUserId?: string, groupFilter?: string) => void;
  onOpenCreatePost: () => void;
  onAcceptFriendRequest: (id: string) => void;
  onDeclineFriendRequest: (id: string) => void;
  onMarkNotificationsRead: () => void;
  onOpenChat: (userId: string) => void;
  onLogout: () => void;
  onSetupServer: () => void;
}

type OpenMenu = 'friends' | 'messages' | 'notifications' | 'create' | 'help' | 'account' | null;

interface RemoteSearchResults {
  users: Array<{ id: string; name: string; username?: string; avatar: string; work?: string; location?: string }>;
  posts: Array<{ id: string; authorName: string; authorAvatar: string; text: string; groupName?: string }>;
  groups: Array<{ id: string; name: string; category: string; coverImage: string; membersCount: number }>;
  pages: Array<{ id: string; name: string; username: string; category: string; avatar: string; verified?: boolean }>;
  marketplace: Array<{ id: string; title: string; price: number; location: string; image: string }>;
}

export default function TopNavbar({
  currentUser,
  users,
  friendRequests,
  notifications,
  chatThreads,
  activeView,
  searchQuery,
  onSearchChange,
  onSelectView,
  onOpenCreatePost,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onMarkNotificationsRead,
  onOpenChat,
  onLogout,
  onSetupServer,
}: TopNavbarProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [remoteResults, setRemoteResults] = useState<RemoteSearchResults | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.ok) {
          setRemoteResults((await response.json()) as RemoteSearchResults);
        } else {
          setRemoteResults(null);
        }
      } catch {
        if (!controller.signal.aborted) setRemoteResults(null);
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const unreadNotifs = notifications.filter((n) => n.unread).length;
  const unreadMessages = chatThreads.reduce((sum, t) => sum + t.unread, 0);

  const q = searchQuery.trim().toLowerCase();
  const matchedUsers = q.length >= 2 ? remoteResults?.users || [] : [];
  const matchedGroups = q.length >= 2 ? remoteResults?.groups || [] : [];
  const matchedPages = q.length >= 2 ? remoteResults?.pages || [] : [];
  const matchedMarketplace = q.length >= 2 ? remoteResults?.marketplace || [] : [];
  const matchedPosts = q.length >= 2 ? remoteResults?.posts || [] : [];

  const toggleMenu = (menu: OpenMenu) => {
    if (menu === 'notifications' && openMenu !== 'notifications') {
      onMarkNotificationsRead();
    }
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 h-[42px] w-full bg-[#4267b2] border-b border-[#29487d] text-white select-none"
    >
      <div className="max-w-[1060px] h-full mx-auto px-2 sm:px-3 flex items-center justify-between gap-2">
        {/* Left: Square f logo + Search Bar */}
        <div className="flex items-center gap-2 flex-1 max-w-[490px]">
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectView('feed');
            }}
            className="shrink-0 cursor-pointer hover:opacity-95"
            title="Fesnuk Home"
          >
            <FesnukSquareIcon className="w-[24px] h-[24px]" />
          </button>

          <div className="relative flex-1 max-w-[445px]">
            <div className="flex items-center h-[24px] bg-white rounded-[2px] overflow-hidden border border-[#29487d]">
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setShowSearchDropdown(true);
                }}
                className="w-full h-full px-2 text-[13px] text-[#1d2129] placeholder-[#90949c] bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="px-1.5 text-[11px] text-[#90949c] hover:text-[#1d2129] cursor-pointer"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSearchDropdown((p) => !p)}
                className="h-full px-3 bg-[#f5f6f7] hover:bg-[#ebedf0] border-l border-[#dddfe2] flex items-center justify-center cursor-pointer"
                aria-label="Search"
              >
                <svg className="w-3.5 h-3.5 text-[#4b4f56]" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M8.5 3a5.5 5.5 0 1 0 3.53 9.71l3.63 3.63a1 1 0 0 0 1.42-1.42l-3.63-3.63A5.5 5.5 0 0 0 8.5 3zM5 8.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>

            {/* Live Search Dropdown */}
            {showSearchDropdown && q && (
              <div className="absolute left-0 right-0 top-[28px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-lg z-50 max-h-[360px] overflow-y-auto">
                {matchedUsers.length === 0 &&
                matchedGroups.length === 0 &&
                matchedPages.length === 0 &&
                matchedMarketplace.length === 0 &&
                matchedPosts.length === 0 &&
                !searchLoading ? (
                  <div className="p-3 text-[12px] text-[#606770]">
                    No results found for &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  <>
                    {searchLoading && (
                      <div className="p-3 text-[12px] text-[#606770]">Searching database...</div>
                    )}
                    {matchedUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDropdown(false);
                          onSelectView('profile', u.id);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer"
                      >
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <div>
                          <div className="text-[13px] font-semibold leading-tight">{u.name}</div>
                          <div className="text-[11px] text-[#606770]">{u.username ? `@${u.username}` : u.location || u.work}</div>
                        </div>
                      </button>
                    ))}
                    {matchedGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDropdown(false);
                          onSelectView('groups');
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer border-t border-[#f0f2f5]"
                      >
                        <span
                          className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                          style={{ backgroundColor: '#1877f2' }}
                        >
                          {g.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-[13px] font-semibold leading-tight">{g.name}</div>
                          <div className="text-[11px] text-[#606770]">{g.membersCount} members · {g.category}</div>
                        </div>
                      </button>
                    ))}
                    {matchedPages.map((page) => (
                      <button key={page.id} type="button" onClick={() => { setShowSearchDropdown(false); onSelectView('pages'); }} className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer border-t border-[#f0f2f5]">
                        <img src={page.avatar} alt={page.name} className="w-7 h-7 rounded-full object-cover" />
                        <div><div className="text-[13px] font-semibold leading-tight">{page.name}{page.verified ? ' ✓' : ''}</div><div className="text-[11px] text-[#606770]">Page · {page.category}</div></div>
                      </button>
                    ))}
                    {matchedMarketplace.map((item) => (
                      <button key={item.id} type="button" onClick={() => { setShowSearchDropdown(false); onSelectView('marketplace'); }} className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer border-t border-[#f0f2f5]">
                        <img src={item.image} alt={item.title} className="w-7 h-7 rounded object-cover" />
                        <div><div className="text-[13px] font-semibold leading-tight">{item.title}</div><div className="text-[11px] text-[#606770]">Marketplace · Rp {item.price.toLocaleString('id-ID')}</div></div>
                      </button>
                    ))}
                    {matchedPosts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDropdown(false);
                          onSelectView('feed');
                        }}
                        className="w-full px-3 py-2 flex items-start gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer border-t border-[#f0f2f5]"
                      >
                        <img
                          src={p.authorAvatar}
                          alt={p.authorName}
                          className="w-6 h-6 rounded-full object-cover mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold">{p.authorName}</div>
                          <div className="text-[11px] text-[#606770] truncate">{p.text}</div>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Nav links + Classic Dark Icon Cluster */}
        <div className="flex items-center gap-0.5 sm:gap-1 relative">
          {/* User Profile Pill */}
          <button
            type="button"
            onClick={() => onSelectView('profile', currentUser.id)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 h-[28px] rounded-[2px] text-[12px] font-bold hover:bg-[#3b5998] cursor-pointer ${
              activeView === 'profile' ? 'bg-[#365899]' : ''
            }`}
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-[22px] h-[22px] rounded-full object-cover border border-white/25"
            />
            <span className="max-w-[80px] truncate">{currentUser.firstName}</span>
          </button>

          <span className="hidden sm:inline-block h-[16px] w-[1px] bg-[#365899] mx-0.5" />

          {/* Home */}
          <button
            type="button"
            onClick={() => onSelectView('feed')}
            className={`px-2 h-[28px] rounded-[2px] text-[12px] font-bold hover:bg-[#3b5998] cursor-pointer ${
              activeView === 'feed' ? 'bg-[#365899]' : ''
            }`}
          >
            Home
          </button>

          {/* Create */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('create')}
              className={`px-2 h-[28px] rounded-[2px] text-[12px] font-bold hover:bg-[#3b5998] cursor-pointer ${
                openMenu === 'create' ? 'bg-[#365899]' : ''
              }`}
            >
              Create
            </button>
            {openMenu === 'create' && (
              <div className="absolute right-0 top-[34px] w-[220px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl py-1 z-50">
                <div className="px-3 py-1.5 text-[11px] font-bold text-[#606770] uppercase tracking-wide border-b border-[#ebedf0]">
                  Create
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenCreatePost();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f6f7] flex items-center gap-2.5 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#e9ebee] flex items-center justify-center text-[14px]">
                    📝
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold">Post</div>
                    <div className="text-[11px] text-[#606770]">Share on News Feed</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectView('pages');
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f6f7] flex items-center gap-2.5 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#e9ebee] flex items-center justify-center text-[14px]">
                    🚩
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold">Fanspage</div>
                    <div className="text-[11px] text-[#606770]">Kelola & buat halaman publik</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectView('groups');
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f6f7] flex items-center gap-2.5 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#e9ebee] flex items-center justify-center text-[14px]">
                    👥
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold">Grup</div>
                    <div className="text-[11px] text-[#606770]">Bangun komunitas diskusi</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectView('marketplace');
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#f5f6f7] flex items-center gap-2.5 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#e9ebee] flex items-center justify-center text-[14px]">
                    🛍️
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold">Marketplace</div>
                    <div className="text-[11px] text-[#606770]">Jual barang di sekitar Anda</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <span className="h-[16px] w-[1px] bg-[#365899] mx-1" />

          {/* Friend Requests */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('friends')}
              className={`relative p-1.5 rounded-[2px] cursor-pointer ${
                openMenu === 'friends' ? 'text-white bg-[#365899]' : 'text-[#1b2b4a] hover:text-[#111b30]'
              }`}
              title="Friend Requests"
              aria-label="Friend Requests"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
              {friendRequests.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-[2px] bg-[#fa3e3e] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {friendRequests.length}
                </span>
              )}
            </button>

            {openMenu === 'friends' && (
              <div className="absolute right-0 top-[34px] w-[320px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl z-50">
                <div className="px-3 py-2 border-b border-[#dddfe2] flex items-center justify-between">
                  <span className="text-[12px] font-bold">Friend Requests</span>
                  <span className="text-[11px] text-[#365899]">
                    {friendRequests.length} pending
                  </span>
                </div>
                {friendRequests.length === 0 ? (
                  <div className="p-4 text-center text-[12px] text-[#606770]">
                    No new friend requests.
                  </div>
                ) : (
                  <div className="divide-y divide-[#ebedf0] max-h-[300px] overflow-y-auto">
                    {friendRequests.map((req) => (
                      <div key={req.id} className="p-2.5 flex items-center gap-2.5">
                        <img
                          src={req.avatar}
                          alt={req.name}
                          className="w-11 h-11 rounded-full object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              onSelectView('profile', req.userId);
                            }}
                            className="text-[13px] font-bold text-[#365899] hover:underline truncate block text-left cursor-pointer"
                          >
                            {req.name}
                          </button>
                          <div className="text-[11px] text-[#606770]">
                            {req.mutualFriends} teman yang sama · {req.timeAgo}
                          </div>
                          <div className="mt-1.5 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onAcceptFriendRequest(req.id)}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeclineFriendRequest(req.id)}
                              className="px-2.5 py-1 text-[11px] font-bold text-[#4b4f56] bg-[#f5f6f7] hover:bg-[#ebedf0] border border-[#ccd0d5] rounded-[2px] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="border-t border-[#ebedf0] p-2 text-center bg-[#f5f6f7]">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSelectView('friends');
                    }}
                    className="text-[12px] font-bold text-[#365899] hover:underline cursor-pointer"
                  >
                    Lihat Semua Pertemanan &amp; Tambah Teman
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Messenger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('messages')}
              className={`relative p-1.5 rounded-[2px] cursor-pointer ${
                openMenu === 'messages' ? 'text-white bg-[#365899]' : 'text-[#1b2b4a] hover:text-[#111b30]'
              }`}
              title="Messages"
              aria-label="Messages"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.14 2 11.25c0 2.9 1.44 5.49 3.7 7.18V22l3.38-1.86c.92.25 1.9.39 2.92.39 5.52 0 10-4.14 10-9.28C22 6.14 17.52 2 12 2zm1 12.48l-2.55-2.72-4.98 2.72 5.48-5.82 2.61 2.72 4.92-2.72-5.48 5.82z" />
              </svg>
              {unreadMessages > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-[2px] bg-[#fa3e3e] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {unreadMessages}
                </span>
              )}
            </button>

            {openMenu === 'messages' && (
              <div className="absolute right-0 top-[34px] w-[320px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl z-50">
                <div className="px-3 py-2 border-b border-[#dddfe2] flex items-center justify-between">
                  <span className="text-[12px] font-bold">Recent Messages</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSelectView('messenger');
                    }}
                    className="text-[11px] text-[#365899] hover:underline cursor-pointer"
                  >
                    Open Messenger
                  </button>
                </div>
                <div className="divide-y divide-[#ebedf0] max-h-[300px] overflow-y-auto">
                  {chatThreads.length === 0 ? (
                    <div className="p-4 text-center text-[12px] text-[#606770]">
                      Belum ada pesan.
                    </div>
                  ) : (
                    chatThreads.map((t) => {
                      const peer = t.peer || users.find((u) => u.id === t.userId);
                      if (!peer) return null;
                      const lastMsg = t.messages[t.messages.length - 1];
                      const isReq =
                        t.status === 'request' && t.initiatorId !== currentUser.id;
                      return (
                        <button
                          key={t.userId}
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            if (isReq) {
                              onSelectView('messenger');
                            } else {
                              onOpenChat(peer.id);
                            }
                          }}
                          className="w-full p-2.5 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            <img
                              src={peer.avatar}
                              alt={peer.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                            {peer.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#42b72a] border-2 border-white" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[13px] font-semibold truncate">
                                {peer.name}
                              </span>
                              {isReq ? (
                                <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold shrink-0">
                                  Permintaan
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#8d949e] shrink-0">
                                  {lastMsg?.timeLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[12px] text-[#606770] truncate">
                              {lastMsg?.text}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('notifications')}
              className={`relative p-1.5 rounded-[2px] cursor-pointer ${
                openMenu === 'notifications'
                  ? 'text-white bg-[#365899]'
                  : 'text-[#1b2b4a] hover:text-[#111b30]'
              }`}
              title="Notifications"
              aria-label="Notifications"
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
              </svg>
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-[2px] bg-[#fa3e3e] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {openMenu === 'notifications' && (
              <div className="absolute right-0 top-[34px] w-[330px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl z-50">
                <div className="px-3 py-2 border-b border-[#dddfe2] flex items-center justify-between">
                  <span className="text-[12px] font-bold">Notifications</span>
                  <span className="text-[11px] text-[#606770]">All caught up</span>
                </div>
                <div className="divide-y divide-[#ebedf0] max-h-[320px] overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        if (
                          n.type === 'friend_request' ||
                          n.type === 'friend_accept'
                        ) {
                          onSelectView('friends');
                        } else if (
                          n.type === 'message' ||
                          n.type === 'message_request'
                        ) {
                          onSelectView('messenger');
                        } else {
                          onSelectView('feed');
                        }
                      }}
                      className={`w-full p-2.5 flex items-start gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer ${
                        n.unread ? 'bg-[#edf2fa]/70' : ''
                      }`}
                    >
                      <img
                        src={n.actorAvatar}
                        alt={n.actorName}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="text-[12px] leading-[16px]">
                        <span className="font-bold">{n.actorName}</span> {n.text}
                        <div className="text-[11px] text-[#365899] mt-0.5">{n.timeAgo}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <span className="hidden sm:inline-block h-[16px] w-[1px] bg-[#365899] mx-0.5" />

          {/* Quick Help */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => toggleMenu('help')}
              className={`p-1.5 rounded-[2px] cursor-pointer ${
                openMenu === 'help' ? 'text-white bg-[#365899]' : 'text-[#1b2b4a] hover:text-[#111b30]'
              }`}
              title="Quick Help"
              aria-label="Quick Help"
            >
              <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
              </svg>
            </button>

            {openMenu === 'help' && (
              <div className="absolute right-0 top-[34px] w-[260px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl p-3 z-50 text-[12px]">
                <div className="font-bold text-[13px] mb-1.5">Fesnuk Quick Guide</div>
                <ul className="space-y-1.5 text-[#4b4f56]">
                  <li>• Hover <strong>Like</strong> on posts to pick 6 reactions.</li>
                  <li>• Click <strong>Create Post</strong> to share text, photos, or tags.</li>
                  <li>• Open <strong>Chat (45)</strong> at bottom-right to message friends.</li>
                  <li>• Use <strong>▼ → Log Out</strong> to view the classic Sign Up page.</li>
                </ul>
              </div>
            )}
          </div>

          {/* Account Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('account')}
              className={`p-1.5 rounded-[2px] cursor-pointer ${
                openMenu === 'account' ? 'text-white bg-[#365899]' : 'text-[#1b2b4a] hover:text-[#111b30]'
              }`}
              title="Account Menu"
              aria-label="Account Menu"
            >
              <svg className="w-[15px] h-[15px]" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5.5 7.5l4.5 5 4.5-5h-9z" />
              </svg>
            </button>

            {openMenu === 'account' && (
              <div className="absolute right-0 top-[34px] w-[240px] bg-white text-[#1d2129] border border-[#dddfe2] rounded-[3px] shadow-xl py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectView('profile', currentUser.id);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[#f5f6f7] text-left cursor-pointer"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-[13px] font-bold">{currentUser.name}</div>
                    <div className="text-[11px] text-[#606770]">See your profile</div>
                  </div>
                </button>

                <div className="my-1 border-t border-[#ebedf0]" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSetupServer();
                  }}
                  className="w-full px-3 py-1.5 text-left text-[12px] hover:bg-[#f5f6f7] text-[#4b4f56] cursor-pointer"
                >
                  Setup Server
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onLogout();
                  }}
                  className="w-full px-3 py-1.5 text-left text-[12px] font-semibold hover:bg-[#4267b2] hover:text-white text-[#1d2129] cursor-pointer"
                >
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

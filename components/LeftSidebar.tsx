'use client';

import React, { useState } from 'react';
import {
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Gamepad2,
  MessageCircle,
  Newspaper,
  Play,
  Store,
  Users,
} from 'lucide-react';
import { ActiveView, ShortcutItem, User } from '@/lib/types';

interface LeftSidebarProps {
  currentUser: User;
  shortcuts: ShortcutItem[];
  activeView: ActiveView;
  activeGroupFilter: string | null;
  pendingRequestsCount?: number;
  onSelectView: (
    view: ActiveView,
    targetUserId?: string,
    groupFilter?: string | null
  ) => void;
}

export default function LeftSidebar({
  currentUser,
  shortcuts,
  activeView,
  activeGroupFilter,
  pendingRequestsCount = 0,
  onSelectView,
}: LeftSidebarProps) {
  const [showMoreShortcuts, setShowMoreShortcuts] = useState(false);
  const [showMoreExplore, setShowMoreExplore] = useState(false);

  const visibleShortcuts = showMoreShortcuts ? shortcuts : shortcuts.slice(0, 5);

  const navBtnClass = (isActive: boolean) =>
    `w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left cursor-pointer transition-all duration-150 ${
      isActive
        ? 'bg-white border border-slate-200/90 shadow-xs font-semibold text-[#1d2129]'
        : 'text-[#1d2129] hover:bg-slate-200/70'
    }`;

  return (
    <aside className="hidden md:block w-[210px] shrink-0 text-[13px] text-[#1d2129] select-none">
      <div className="sticky top-[58px] space-y-4">
        {/* User Profile Row */}
        <button
          type="button"
          onClick={() => onSelectView('profile', currentUser.id)}
          className={navBtnClass(activeView === 'profile')}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <span className="truncate">{currentUser.name}</span>
          </span>
        </button>

        {/* Main Navigation */}
        <nav className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectView('feed', undefined, null)}
            className={navBtnClass(activeView === 'feed' && !activeGroupFilter)}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#1877f2] text-white flex items-center justify-center shrink-0">
                <Newspaper className="w-3.5 h-3.5" />
              </span>
              <span>News Feed</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('friends')}
            className={navBtnClass(activeView === 'friends')}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#42b72a] text-white flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </span>
              <span>Friends</span>
            </span>
            {pendingRequestsCount > 0 && (
              <span className="text-[11px] font-bold text-white bg-[#fa3e3e] px-1.5 py-0.5 rounded-full">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('messenger')}
            className={navBtnClass(activeView === 'messenger')}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0084ff] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-3.5 h-3.5" />
              </span>
              <span>Messenger</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('watch')}
            className={navBtnClass(activeView === 'watch')}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#2176ff] text-white flex items-center justify-center shrink-0">
                <Play className="w-3.5 h-3.5 fill-current" />
              </span>
              <span>Watch</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('marketplace')}
            className={navBtnClass(activeView === 'marketplace')}
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#0ea5e9] text-white flex items-center justify-center shrink-0">
                <Store className="w-3.5 h-3.5" />
              </span>
              <span>Marketplace</span>
            </span>
          </button>
        </nav>

        {/* Shortcuts */}
        <div>
          <div className="px-2.5 mb-1.5 text-[11px] font-bold text-[#65676b] uppercase tracking-wider">
            Shortcuts
          </div>
          <div className="space-y-0.5">
            {visibleShortcuts.map((sc) => {
              const isSelected =
                activeView === 'feed' &&
                activeGroupFilter &&
                sc.name.toLowerCase().includes(activeGroupFilter.toLowerCase());
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() =>
                    onSelectView('feed', undefined, sc.name.replace('...', ''))
                  }
                  className={navBtnClass(Boolean(isSelected))}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-md text-white text-[9px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: sc.color }}
                    >
                      {sc.iconText}
                    </span>
                    <span className="truncate text-[12.5px]">{sc.name}</span>
                  </span>
                  {sc.badge && (
                    <span className="text-[11px] font-medium text-[#65676b] bg-slate-200/80 px-1.5 py-0.5 rounded-full ml-1 shrink-0">
                      {sc.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowMoreShortcuts((p) => !p)}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-[12px] font-medium text-[#365899] hover:bg-slate-200/70 rounded-lg cursor-pointer transition-colors"
            >
              {showMoreShortcuts ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>{showMoreShortcuts ? 'See Less' : 'See More...'}</span>
            </button>
          </div>
        </div>

        {/* Explore */}
        <div>
          <div className="px-2.5 mb-1.5 text-[11px] font-bold text-[#65676b] uppercase tracking-wider">
            Explore
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectView('saved')}
              className={navBtnClass(activeView === 'saved')}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#e83e8c] text-white flex items-center justify-center shrink-0">
                  <Bookmark className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px]">Saved Posts</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('pages')}
              className={navBtnClass(activeView === 'pages')}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#f97316] text-white flex items-center justify-center shrink-0">
                  <Flag className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px]">Pages</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('memories')}
              className={navBtnClass(activeView === 'memories')}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#3b82f6] text-white flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px]">Memories</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('groups')}
              className={navBtnClass(activeView === 'groups')}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#1877f2] text-white flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px]">Groups</span>
              </span>
              <span className="text-[11px] font-medium text-[#65676b] bg-slate-200/80 px-1.5 py-0.5 rounded-full">
                {shortcuts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('events')}
              className={navBtnClass(activeView === 'events')}
            >
              <span className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#ef4444] text-white flex items-center justify-center shrink-0">
                  <CalendarDays className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px]">Events</span>
              </span>
              <span className="text-[11px] font-medium text-[#65676b] bg-slate-200/80 px-1.5 py-0.5 rounded-full">
                2
              </span>
            </button>

            {showMoreExplore && (
              <button
                type="button"
                onClick={() => onSelectView('watch')}
                className={navBtnClass(activeView === 'watch')}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-[#0ea5e9] text-white flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[12.5px]">Gaming Video</span>
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMoreExplore((p) => !p)}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-[12px] font-medium text-[#365899] hover:bg-slate-200/70 rounded-lg cursor-pointer transition-colors"
            >
              {showMoreExplore ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>{showMoreExplore ? 'See Less' : 'See More...'}</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

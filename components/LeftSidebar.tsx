'use client';

import React, { useState } from 'react';
import { ActiveView, ShortcutItem, User } from '@/lib/types';

interface LeftSidebarProps {
  currentUser: User;
  shortcuts: ShortcutItem[];
  activeView: ActiveView;
  activeGroupFilter: string | null;
  onSelectView: (view: ActiveView, targetUserId?: string, groupFilter?: string | null) => void;
}

export default function LeftSidebar({
  currentUser,
  shortcuts,
  activeView,
  activeGroupFilter,
  onSelectView,
}: LeftSidebarProps) {
  const [showMoreShortcuts, setShowMoreShortcuts] = useState(false);
  const [showMoreExplore, setShowMoreExplore] = useState(false);

  const visibleShortcuts = showMoreShortcuts ? shortcuts : shortcuts.slice(0, 5);

  return (
    <aside className="hidden md:block w-[185px] shrink-0 text-[13px] text-[#1d2129] select-none">
      <div className="sticky top-[54px] space-y-3">
        {/* User Profile Row */}
        <button
          type="button"
          onClick={() => onSelectView('profile', currentUser.id)}
          className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
            activeView === 'profile'
              ? 'bg-white border border-[#dddfe2] font-bold'
              : 'hover:bg-[#dfe1e5]'
          }`}
        >
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-5 h-5 rounded-full object-cover shrink-0"
          />
          <span className="truncate">{currentUser.name}</span>
        </button>

        {/* Main Navigation */}
        <nav className="space-y-0.5">
          <button
            type="button"
            onClick={() => onSelectView('feed', undefined, null)}
            className={`w-full flex items-center justify-between px-1.5 py-1.5 rounded-[2px] text-left cursor-pointer ${
              activeView === 'feed' && !activeGroupFilter
                ? 'bg-white border border-[#dddfe2] font-bold'
                : 'hover:bg-[#dfe1e5]'
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-[3px] bg-[#1877f2] text-white flex items-center justify-center text-[11px]">
                📰
              </span>
              <span>News Feed</span>
            </span>
            <span className="text-[#606770] text-[12px] leading-none">•••</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('messenger')}
            className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded-[2px] text-left cursor-pointer ${
              activeView === 'messenger'
                ? 'bg-white border border-[#dddfe2] font-bold'
                : 'hover:bg-[#dfe1e5]'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#0084ff] text-white flex items-center justify-center text-[11px]">
              ⚡
            </span>
            <span>Messenger</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('watch')}
            className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded-[2px] text-left cursor-pointer ${
              activeView === 'watch'
                ? 'bg-white border border-[#dddfe2] font-bold'
                : 'hover:bg-[#dfe1e5]'
            }`}
          >
            <span className="w-5 h-5 rounded-[3px] bg-[#2176ff] text-white flex items-center justify-center text-[10px]">
              ▶
            </span>
            <span>Watch</span>
          </button>
        </nav>

        {/* Shortcuts */}
        <div>
          <div className="px-1.5 mb-1 text-[11px] font-bold text-[#616770] uppercase tracking-wide">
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
                  className={`w-full flex items-center justify-between px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                    isSelected
                      ? 'bg-white border border-[#dddfe2] font-bold'
                      : 'hover:bg-[#dfe1e5]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded-[3px] text-white text-[9px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: sc.color }}
                    >
                      {sc.iconText}
                    </span>
                    <span className="truncate text-[12.5px]">{sc.name}</span>
                  </span>
                  {sc.badge && (
                    <span className="text-[11px] text-[#8d949e] ml-1 shrink-0">
                      {sc.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowMoreShortcuts((p) => !p)}
              className="w-full flex items-center gap-2 px-1.5 py-1 text-[12px] text-[#365899] hover:bg-[#dfe1e5] rounded-[2px] cursor-pointer"
            >
              <span className="text-[#606770] text-[10px]">
                {showMoreShortcuts ? '▴' : '▾'}
              </span>
              <span>{showMoreShortcuts ? 'See Less' : 'See More...'}</span>
            </button>
          </div>
        </div>

        {/* Explore */}
        <div>
          <div className="px-1.5 mb-1 text-[11px] font-bold text-[#616770] uppercase tracking-wide">
            Explore
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectView('saved')}
              className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                activeView === 'saved'
                  ? 'bg-white border border-[#dddfe2] font-bold'
                  : 'hover:bg-[#dfe1e5]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-[#e83e8c] text-white flex items-center justify-center text-[11px]">
                🔖
              </span>
              <span className="truncate text-[12.5px]">Saved Posts</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('pages')}
              className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                activeView === 'pages'
                  ? 'bg-white border border-[#dddfe2] font-bold'
                  : 'hover:bg-[#dfe1e5]'
              }`}
            >
              <span className="w-5 h-5 rounded-[3px] bg-[#f97316] text-white flex items-center justify-center text-[11px]">
                ⚑
              </span>
              <span className="truncate text-[12.5px]">Pages</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('memories')}
              className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                activeView === 'memories'
                  ? 'bg-white border border-[#dddfe2] font-bold'
                  : 'hover:bg-[#dfe1e5]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-[#3b82f6] text-white flex items-center justify-center text-[11px]">
                🕒
              </span>
              <span className="truncate text-[12.5px]">Memories</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('groups')}
              className={`w-full flex items-center justify-between px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                activeView === 'groups'
                  ? 'bg-white border border-[#dddfe2] font-bold'
                  : 'hover:bg-[#dfe1e5]'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1877f2] text-white flex items-center justify-center text-[11px]">
                  👥
                </span>
                <span className="text-[12.5px]">Groups</span>
              </span>
              <span className="text-[11px] text-[#8d949e]">4</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('events')}
              className={`w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left cursor-pointer ${
                activeView === 'events'
                  ? 'bg-white border border-[#dddfe2] font-bold'
                  : 'hover:bg-[#dfe1e5]'
              }`}
            >
              <span className="w-5 h-5 rounded-[3px] bg-[#ef4444] text-white flex items-center justify-center text-[10px] font-bold">
                2
              </span>
              <span className="truncate text-[12.5px]">Events</span>
            </button>

            {showMoreExplore && (
              <button
                type="button"
                onClick={() => onSelectView('watch')}
                className="w-full flex items-center gap-2 px-1.5 py-1 rounded-[2px] text-left hover:bg-[#dfe1e5] cursor-pointer"
              >
                <span className="w-5 h-5 rounded-[3px] bg-[#0ea5e9] text-white flex items-center justify-center text-[11px]">
                  🎮
                </span>
                <span className="truncate text-[12.5px]">Gaming Video</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMoreExplore((p) => !p)}
              className="w-full flex items-center gap-2 px-1.5 py-1 text-[12px] text-[#365899] hover:bg-[#dfe1e5] rounded-[2px] cursor-pointer"
            >
              <span className="text-[#606770] text-[10px]">
                {showMoreExplore ? '▴' : '▾'}
              </span>
              <span>{showMoreExplore ? 'See Less' : 'See More...'}</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

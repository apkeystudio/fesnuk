'use client';

import React, { useState } from 'react';
import { GameStream, PopularGame } from '@/lib/types';
import { GAME_STREAMS, POPULAR_GAMES } from '@/lib/seed';

interface RightSidebarProps {
  onSendBirthdayWish: (message: string) => void;
  onOpenStream: (stream: GameStream) => void;
  onOpenPages: () => void;
}

export default function RightSidebar({
  onSendBirthdayWish,
  onOpenStream,
  onOpenPages,
}: RightSidebarProps) {
  const [showBirthdayInput, setShowBirthdayInput] = useState(false);
  const [birthdayText, setBirthdayText] = useState('Happy Birthday Sojol! 🎂🎉');
  const [birthdaySent, setBirthdaySent] = useState(false);

  const [showPagesDetail, setShowPagesDetail] = useState(false);
  const [streamIdx, setStreamIdx] = useState(0);
  const [selectedGameModal, setSelectedGameModal] = useState<PopularGame | null>(null);

  const currentStream = GAME_STREAMS[streamIdx];

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!birthdayText.trim()) return;
    onSendBirthdayWish(birthdayText.trim());
    setBirthdaySent(true);
    setShowBirthdayInput(false);
  };

  // Recommendations and live streams must come from database collections.
  // Keep the sidebar empty until those collections are connected.
  if (true) return null;

  return (
    <aside className="hidden lg:block w-[290px] shrink-0 space-y-3 text-[12px] text-[#1d2129]">
      {/* Birthday Card */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-3 transition-shadow duration-200 hover:shadow-sm">
        <button
          type="button"
          onClick={() => {
            if (!birthdaySent) setShowBirthdayInput((p) => !p);
          }}
          className="w-full flex items-center gap-2 text-left cursor-pointer group"
        >
          <span className="text-[16px] shrink-0">🎁</span>
          <span className="leading-[16px]">
            <strong className="text-[#365899] group-hover:underline">
              Sojol Sojol
            </strong>
            &apos;s birthday is today
          </span>
        </button>

        {birthdaySent && (
          <div className="mt-2 rounded-[2px] bg-[#edf2fa] border border-[#d3dfef] px-2 py-1 text-[11px] text-[#365899]">
            ✓ Birthday wish posted to Sojol&apos;s timeline!
          </div>
        )}

        {showBirthdayInput && !birthdaySent && (
          <form onSubmit={handleWishSubmit} className="mt-2 flex gap-1.5">
            <input
              type="text"
              value={birthdayText}
              onChange={(e) => setBirthdayText(e.target.value)}
              className="flex-1 px-2 py-1 text-[12px] border border-[#ccd0d5] rounded-[2px] focus:outline-none focus:border-[#4267b2]"
            />
            <button
              type="submit"
              className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer"
            >
              Send
            </button>
          </form>
        )}
      </div>

      {/* Your Pages Card */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-3 transition-shadow duration-200 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowPagesDetail((p) => !p)}
            className="font-bold text-[13px] text-[#4b4f56] hover:text-[#1d2129] cursor-pointer flex items-center gap-1"
          >
            <span>Your Pages (3)</span>
            <span className="text-[10px]">{showPagesDetail ? '▴' : '▾'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPages}
            className="text-[#606770] hover:text-[#1d2129] font-bold cursor-pointer"
            title="Manage Pages"
          >
            •••
          </button>
        </div>

        {showPagesDetail && (
          <div className="mt-2.5 pt-2 border-t border-[#ebedf0] space-y-2">
            {[
              { name: 'Gamers Of Bangladesh', likes: '18.4K likes', notif: '9' },
              { name: 'Football Freak™', likes: '42.1K likes', notif: '20+' },
              { name: 'Band Lost Innocence', likes: '4.9K likes', notif: '3' },
            ].map((pg) => (
              <button
                key={pg.name}
                type="button"
                onClick={onOpenPages}
                className="w-full flex items-center justify-between p-1.5 rounded-[3px] hover:bg-[#f5f6f7] text-left cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-[#365899]">{pg.name}</div>
                  <div className="text-[11px] text-[#606770]">{pg.likes}</div>
                </div>
                <span className="px-1.5 py-0.5 rounded-full bg-[#e9ebee] text-[10px] font-bold text-[#4b4f56]">
                  {pg.notif}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Gaming Video Card */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden transition-shadow duration-200 hover:shadow-sm">
        <div className="px-3 py-2 border-b border-[#ebedf0] flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-bold text-[13px] text-[#4b4f56]">
            <span className="w-5 h-5 rounded-[3px] bg-[#0ea5e9] text-white flex items-center justify-center text-[11px]">
              🎮
            </span>
            <span>Gaming Video</span>
          </div>
          <span className="text-[11px] text-[#365899] font-semibold">
            {streamIdx + 1}/{GAME_STREAMS.length}
          </span>
        </div>

        {/* Live Featured Stream Carousel */}
        <div className="relative group">
          <button
            type="button"
            onClick={() => onOpenStream(currentStream)}
            className="block w-full text-left cursor-pointer"
          >
            <img
              src={currentStream.thumbnail}
              alt={`${currentStream.streamerName} playing ${currentStream.gameTitle}`}
              className="w-full h-[155px] object-cover"
            />
          </button>

          {/* LIVE + Viewer Count Badges */}
          <div className="absolute top-2 left-2 flex items-center gap-1.5 pointer-events-none">
            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#e0245e] text-white text-[10px] font-bold tracking-wide">
              LIVE
            </span>
            <span className="px-1.5 py-0.5 rounded-[2px] bg-black/65 text-white text-[10px] font-semibold">
              👁 {currentStream.viewers}
            </span>
          </div>

          {/* Left / Right Carousel Buttons */}
          <button
            type="button"
            onClick={() =>
              setStreamIdx((prev) => (prev - 1 + GAME_STREAMS.length) % GAME_STREAMS.length)
            }
            className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center text-[16px] cursor-pointer"
            aria-label="Previous stream"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setStreamIdx((prev) => (prev + 1) % GAME_STREAMS.length)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center text-[16px] cursor-pointer"
            aria-label="Next stream"
          >
            ›
          </button>

          {/* Streamer Overlay */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-2.5 flex items-center gap-2 pointer-events-none">
            <img
              src={currentStream.streamerAvatar}
              alt={currentStream.streamerName}
              className="w-7 h-7 rounded-full border border-white/60 object-cover"
            />
            <div className="text-white leading-tight">
              <div className="font-bold text-[12px]">{currentStream.streamerName}</div>
              <div className="text-[11px] text-white/80">{currentStream.gameTitle}</div>
            </div>
          </div>
        </div>

        {/* Live Now in Popular Games 3x2 Grid */}
        <div className="p-2.5">
          <div className="text-[13px] font-bold text-[#1d2129] mb-2">
            Live Now <span className="font-normal">in Popular Games</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {POPULAR_GAMES.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => setSelectedGameModal(game)}
                className="relative rounded-[3px] overflow-hidden border border-[#dddfe2] hover:opacity-90 transition-opacity cursor-pointer group"
              >
                <img
                  src={game.cover}
                  alt={game.title}
                  className="w-full h-[108px] object-cover"
                />
                <div className="absolute top-1 left-1 px-1 py-0.5 rounded-[2px] bg-[#e0245e] text-white text-[8px] font-bold">
                  LIVE
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Popular Game Preview Modal */}
      {selectedGameModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-backdrop-enter">
          <div className="w-full max-w-[400px] bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-modal-enter">
            <div className="bg-[#4267b2] text-white px-4 py-2.5 flex items-center justify-between">
              <span className="font-bold text-[14px]">{selectedGameModal!.title}</span>
              <button
                type="button"
                onClick={() => setSelectedGameModal(null)}
                className="text-white/90 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-4 flex gap-3 items-center">
              <img
                src={selectedGameModal!.cover}
                alt={selectedGameModal!.title}
                className="w-20 h-26 rounded-[3px] object-cover border border-[#dddfe2]"
              />
              <div>
                <div className="text-[15px] font-bold">{selectedGameModal!.title}</div>
                <div className="text-[12px] text-[#606770]">{selectedGameModal!.subtitle}</div>
                <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef2f2] text-[#dc2626] text-[11px] font-bold">
                  ● {selectedGameModal!.viewers}
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGameModal(null);
                      onOpenStream(GAME_STREAMS[0]);
                    }}
                    className="px-3 py-1.5 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer"
                  >
                    Watch Featured Stream
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

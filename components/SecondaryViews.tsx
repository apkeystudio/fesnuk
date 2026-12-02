'use client';

import React, { useState } from 'react';
import {
  ActiveView,
  ChatThread,
  GameStream,
  Post,
  ReactionType,
  ShortcutItem,
  User,
} from '@/lib/types';
import { GAME_STREAMS } from '@/lib/seed';
import PostCard from './PostCard';

interface SecondaryViewsProps {
  view: Exclude<ActiveView, 'feed' | 'profile'>;
  currentUser: User;
  friends: User[];
  posts: Post[];
  shortcuts: ShortcutItem[];
  threads: ChatThread[];
  onSendMessage: (userId: string, text: string) => void;
  onReact: (postId: string, reaction: ReactionType) => void;
  onComment: (postId: string, text: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAuthorClick: (userId: string) => void;
  onSelectGroupFeed: (groupName: string) => void;
  onOpenStream: (stream: GameStream) => void;
}

export default function SecondaryViews({
  view,
  currentUser,
  friends,
  posts,
  shortcuts,
  threads,
  onSendMessage,
  onReact,
  onComment,
  onToggleCommentLike,
  onShare,
  onToggleSave,
  onDeletePost,
  onAuthorClick,
  onSelectGroupFeed,
  onOpenStream,
}: SecondaryViewsProps) {
  const [selectedPeerId, setSelectedPeerId] = useState(friends[0]?.id || '');
  const [msgText, setMsgText] = useState('');
  const [joinedGroups, setJoinedGroups] = useState<string[]>([
    'Gamers Of Bangla...',
    'Football Freak™',
  ]);
  const [rsvpEvents, setRsvpEvents] = useState<Record<string, boolean>>({});

  if (view === 'messenger') {
    const activePeer = friends.find((f) => f.id === selectedPeerId) || friends[0];
    const activeThread = threads.find((t) => t.userId === activePeer?.id);

    return (
      <div className="bg-white border border-[#dddfe2] rounded-[3px] overflow-hidden grid grid-cols-1 sm:grid-cols-[200px_1fr] min-h-[470px]">
        <div className="border-r border-[#dddfe2] bg-[#f5f6f7]">
          <div className="p-3 font-bold text-[14px] border-b border-[#dddfe2]">
            Chats
          </div>
          <div className="divide-y divide-[#ebedf0]">
            {friends.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedPeerId(f.id)}
                className={`w-full p-2.5 flex items-center gap-2 text-left cursor-pointer ${
                  activePeer?.id === f.id ? 'bg-[#e7f3ff]' : 'hover:bg-[#ebedf0]'
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={f.avatar}
                    alt={f.name}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  {f.isOnline && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#42b72a] border-2 border-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold truncate">{f.name}</div>
                  <div className="text-[11px] text-[#606770]">
                    {f.isOnline ? 'Active now' : 'Offline'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col">
          {activePeer && (
            <>
              <div className="px-4 py-2.5 border-b border-[#dddfe2] flex items-center gap-2.5">
                <img
                  src={activePeer.avatar}
                  alt={activePeer.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
                <div>
                  <div className="text-[13px] font-bold">{activePeer.name}</div>
                  <div className="text-[11px] text-[#42b72a]">
                    {activePeer.isOnline ? 'Active now' : 'Recently active'}
                  </div>
                </div>
              </div>

              <div className="flex-1 p-4 space-y-2.5 bg-[#f5f6f7] overflow-y-auto max-h-[360px]">
                {(activeThread?.messages || []).map((m) => {
                  const isMe = m.senderId === currentUser.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[75%] px-3 py-1.5 rounded-[16px] text-[13px] ${
                          isMe
                            ? 'bg-[#0084ff] text-white'
                            : 'bg-white border border-[#dddfe2] text-[#1d2129]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[10px] text-[#8d949e] mt-0.5">
                        {m.timeLabel}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!msgText.trim()) return;
                  onSendMessage(activePeer.id, msgText.trim());
                  setMsgText('');
                }}
                className="p-2.5 border-t border-[#dddfe2] bg-white flex gap-2"
              >
                <input
                  type="text"
                  placeholder={`Message ${activePeer.firstName}...`}
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-full bg-[#f2f3f5] border border-[#ccd0d5] text-[13px] focus:outline-none focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#4267b2] hover:bg-[#365899] text-white text-[12px] font-bold cursor-pointer"
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  if (view === 'watch') {
    return (
      <div className="space-y-3">
        <div className="bg-white border border-[#dddfe2] rounded-[3px] p-3">
          <h2 className="text-[16px] font-bold">Watch · Gaming & Live Streams</h2>
          <p className="text-[12px] text-[#606770]">
            Featured live streams and community highlights
          </p>
        </div>
        {GAME_STREAMS.map((stream) => (
          <div
            key={stream.id}
            className="bg-white border border-[#dddfe2] rounded-[3px] overflow-hidden"
          >
            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <div className="text-[13px] font-bold text-[#365899]">
                    {stream.streamerName}
                  </div>
                  <div className="text-[11px] text-[#606770]">
                    Streaming {stream.gameTitle} · {stream.viewers} watching
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-[2px] bg-[#e0245e] text-white text-[10px] font-bold">
                LIVE
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenStream(stream)}
              className="relative block w-full cursor-pointer group"
            >
              <img
                src={stream.thumbnail}
                alt={stream.gameTitle}
                className="w-full h-[230px] object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors">
                <span className="w-12 h-12 rounded-full bg-black/70 text-white flex items-center justify-center text-[20px]">
                  ▶
                </span>
              </span>
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (view === 'saved') {
    const savedPosts = posts.filter((p) => p.isSaved);
    return (
      <div className="space-y-3">
        <div className="bg-white border border-[#dddfe2] rounded-[3px] p-3">
          <h2 className="text-[16px] font-bold">Saved Posts</h2>
          <p className="text-[12px] text-[#606770]">
            Posts you bookmarked from your News Feed
          </p>
        </div>
        {savedPosts.length === 0 ? (
          <div className="bg-white border border-[#dddfe2] rounded-[3px] p-6 text-center text-[13px] text-[#606770]">
            You haven&apos;t saved any posts yet. Click <strong>••• → Save Post</strong> on any post!
          </div>
        ) : (
          savedPosts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              currentUser={currentUser}
              onReact={onReact}
              onComment={onComment}
              onToggleCommentLike={onToggleCommentLike}
              onShare={onShare}
              onToggleSave={onToggleSave}
              onDeletePost={onDeletePost}
              onAuthorClick={onAuthorClick}
            />
          ))
        )}
      </div>
    );
  }

  if (view === 'groups') {
    return (
      <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4 space-y-3">
        <h2 className="text-[16px] font-bold">Groups</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {shortcuts.map((sc) => {
            const joined = joinedGroups.includes(sc.name);
            return (
              <div
                key={sc.id}
                className="p-3 border border-[#dddfe2] rounded-[3px] flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectGroupFeed(sc.name.replace('...', ''))}
                  className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  <span
                    className="w-10 h-10 rounded-[4px] text-white font-bold text-[12px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: sc.color }}
                  >
                    {sc.iconText}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#365899] truncate hover:underline">
                      {sc.name}
                    </div>
                    <div className="text-[11px] text-[#606770]">
                      Community Group
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setJoinedGroups((prev) =>
                      joined
                        ? prev.filter((n) => n !== sc.name)
                        : [...prev, sc.name]
                    )
                  }
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-[2px] cursor-pointer ${
                    joined
                      ? 'bg-[#f5f6f7] border border-[#ccd0d5] text-[#4b4f56]'
                      : 'bg-[#4267b2] text-white'
                  }`}
                >
                  {joined ? 'Joined' : 'Join'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (view === 'pages') {
    return (
      <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4 space-y-3">
        <h2 className="text-[16px] font-bold">Your Pages (3)</h2>
        {[
          { name: 'Gamers Of Bangladesh', cat: 'Gaming Community', likes: '18,420 likes' },
          { name: 'Football Freak™', cat: 'Sports & Media', likes: '42,100 likes' },
          { name: 'Band Lost Innocence', cat: 'Musician / Band', likes: '4,950 likes' },
        ].map((pg) => (
          <div
            key={pg.name}
            className="p-3 border border-[#dddfe2] rounded-[3px] flex items-center justify-between"
          >
            <div>
              <div className="text-[14px] font-bold text-[#365899]">{pg.name}</div>
              <div className="text-[12px] text-[#606770]">
                {pg.cat} · {pg.likes}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectGroupFeed(pg.name)}
              className="px-3 py-1.5 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer"
            >
              View Posts
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (view === 'events') {
    const events = [
      { id: 'ev-1', date: 'DEC 5', title: 'Valorant Bangladesh Weekend Cup', where: 'Online Discord & Riot Custom' },
      { id: 'ev-2', date: 'DEC 12', title: 'Band Lost Innocence Acoustic Night', where: 'Dhaka Studio Stage' },
    ];
    return (
      <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4 space-y-3">
        <h2 className="text-[16px] font-bold">Upcoming Events</h2>
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-3 border border-[#dddfe2] rounded-[3px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[4px] border border-[#dddfe2] bg-[#f5f6f7] flex flex-col items-center justify-center">
                <span className="text-[10px] font-bold text-[#dc2626]">
                  {ev.date.split(' ')[0]}
                </span>
                <span className="text-[15px] font-bold text-[#1d2129]">
                  {ev.date.split(' ')[1]}
                </span>
              </div>
              <div>
                <div className="text-[13px] font-bold text-[#365899]">{ev.title}</div>
                <div className="text-[11px] text-[#606770]">{ev.where}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setRsvpEvents((prev) => ({ ...prev, [ev.id]: !prev[ev.id] }))
              }
              className={`px-3 py-1 text-[12px] font-bold rounded-[2px] cursor-pointer ${
                rsvpEvents[ev.id]
                  ? 'bg-[#e7f3ff] text-[#1877f2] border border-[#1877f2]'
                  : 'bg-[#f5f6f7] text-[#4b4f56] border border-[#ccd0d5]'
              }`}
            >
              {rsvpEvents[ev.id] ? '✓ Going' : '★ Interested'}
            </button>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#dddfe2] rounded-[3px] p-6 text-center space-y-2">
      <div className="text-[28px]">🕒</div>
      <h2 className="text-[16px] font-bold">On This Day · Memories</h2>
      <p className="text-[13px] text-[#606770]">
        You joined Fesnuk and connected with {friends.length} friends. Keep sharing moments!
      </p>
    </div>
  );
}

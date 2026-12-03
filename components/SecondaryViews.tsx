'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  CalendarDays,
  Check,
  Clock,
  Eye,
  Inbox,
  MapPin,
  MessageCircle,
  Play,
  Search,
  Send,
  Sparkles,
  Star,
  Tv,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ActiveView,
  ChatThread,
  FriendsOverviewPayload,
  GameStream,
  Post,
  ReactionType,
  User,
} from '@/lib/types';
import { GAME_STREAMS } from '@/lib/seed';
import PostCard from './PostCard';

interface SecondaryViewsProps {
  view: Exclude<
    ActiveView,
    'feed' | 'profile' | 'friends' | 'pages' | 'groups' | 'marketplace'
  >;
  currentUser: User;
  friends: User[];
  allUsers?: User[];
  friendsOverview?: FriendsOverviewPayload | null;
  pusherConnected?: boolean;
  posts: Post[];
  threads: ChatThread[];
  onSendMessage: (userId: string, text: string) => void;
  onAcceptChatRequest?: (conversationId: string) => void;
  onDeclineChatRequest?: (conversationId: string) => void;
  onMarkThreadRead?: (peerId: string, conversationId?: string) => void;
  onAddFriend?: (targetUserId: string) => void;
  onReact: (postId: string, reaction: ReactionType) => void;
  onComment: (postId: string, text: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAuthorClick: (userId: string) => void;
  onOpenStream: (stream: GameStream) => void;
}

function ViewHeader({
  icon,
  iconBg,
  title,
  subtitle,
  badge,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-10 h-10 rounded-xl ${iconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h1 className="text-[16px] font-bold text-[#1d2129] leading-tight">
            {title}
          </h1>
          <p className="text-[12px] text-[#65676b] mt-0.5 truncate">{subtitle}</p>
        </div>
      </div>
      {badge && (
        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold shrink-0">
          {badge}
        </span>
      )}
    </div>
  );
}

export default function SecondaryViews({
  view,
  currentUser,
  friends,
  allUsers = [],
  friendsOverview,
  pusherConnected = false,
  posts,
  threads,
  onSendMessage,
  onAcceptChatRequest,
  onDeclineChatRequest,
  onMarkThreadRead,
  onAddFriend,
  onReact,
  onComment,
  onToggleCommentLike,
  onShare,
  onToggleSave,
  onDeletePost,
  onAuthorClick,
  onOpenStream,
}: SecondaryViewsProps) {
  const [selectedPeerId, setSelectedPeerId] = useState(friends[0]?.id || '');
  const [messengerTab, setMessengerTab] = useState<'inbox' | 'requests'>('inbox');
  const [chatSearch, setChatSearch] = useState('');
  const [msgText, setMsgText] = useState('');
  const [rsvpEvents, setRsvpEvents] = useState<Record<string, boolean>>({});
  const msgContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedThreadForScroll = threads.find((t) => t.userId === selectedPeerId);
  const selectedMsgCount = selectedThreadForScroll?.messages.length ?? 0;

  useEffect(() => {
    if (view !== 'messenger') return;
    const el = msgContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [view, selectedPeerId, selectedMsgCount]);

  if (view === 'messenger') {
    const contactPool = allUsers.length > 0 ? allUsers : friends;
    const friendIds = new Set(
      (friendsOverview?.friends || []).map((f) => f.user.id)
    );
    const incomingRequests = threads.filter(
      (t) => t.status === 'request' && t.initiatorId !== currentUser.id
    );
    const activeAndOutgoingThreads = threads.filter(
      (t) => !(t.status === 'request' && t.initiatorId !== currentUser.id)
    );

    const resolvePeer = (uid: string): User | undefined =>
      threads.find((t) => t.userId === uid)?.peer ||
      contactPool.find((u) => u.id === uid) ||
      friends.find((u) => u.id === uid);

    const visibleList =
      messengerTab === 'requests'
        ? incomingRequests
            .map((t) => ({
              user: resolvePeer(t.userId),
              thread: t,
            }))
            .filter((x): x is { user: User; thread: ChatThread } => Boolean(x.user))
        : (() => {
            const seen = new Set<string>();
            const list: Array<{ user: User; thread?: ChatThread }> = [];
            for (const t of activeAndOutgoingThreads) {
              const u = resolvePeer(t.userId);
              if (u && u.id !== currentUser.id && !seen.has(u.id)) {
                seen.add(u.id);
                list.push({ user: u, thread: t });
              }
            }
            for (const u of contactPool) {
              if (u.id !== currentUser.id && !seen.has(u.id)) {
                seen.add(u.id);
                list.push({ user: u, thread: undefined });
              }
            }
            return list;
          })();

    const qChat = chatSearch.trim().toLowerCase();
    const filteredList = visibleList.filter(
      ({ user }) =>
        !qChat ||
        user.name.toLowerCase().includes(qChat) ||
        (user.username && user.username.toLowerCase().includes(qChat))
    );

    const activePeer =
      resolvePeer(selectedPeerId) || filteredList[0]?.user || contactPool[0];
    const activeThread = threads.find((t) => t.userId === activePeer?.id);
    const isPeerFriend = activePeer
      ? friendIds.has(activePeer.id) || Boolean(activeThread?.isFriend)
      : false;
    const isIncomingRequest =
      activeThread?.status === 'request' &&
      activeThread.initiatorId !== currentUser.id;
    const isOutgoingRequest =
      (activeThread?.status === 'request' &&
        activeThread.initiatorId === currentUser.id) ||
      (!isPeerFriend && !activeThread);

    return (
      <div className="space-y-3.5">
        <ViewHeader
          icon={<MessageCircle className="w-5 h-5" />}
          iconBg="bg-[#0084ff]"
          title="Messenger"
          subtitle="Live chat real-time & permintaan pesan untuk non-teman"
          badge={
            pusherConnected
              ? `● Live · ${incomingRequests.length} permintaan`
              : `${incomingRequests.length} permintaan`
          }
        />

        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden grid grid-cols-1 sm:grid-cols-[235px_1fr] min-h-[500px]">
          <div className="border-b sm:border-b-0 sm:border-r border-slate-200/80 bg-slate-50/70 flex flex-col">
            <div className="p-2.5 border-b border-slate-200/80 space-y-2 bg-white">
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMessengerTab('inbox')}
                  className={`py-1.5 rounded-md text-[11.5px] font-bold cursor-pointer transition-colors ${
                    messengerTab === 'inbox'
                      ? 'bg-white text-[#1877f2] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Utama
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMessengerTab('requests');
                    if (incomingRequests[0]) {
                      setSelectedPeerId(incomingRequests[0].userId);
                    }
                  }}
                  className={`py-1.5 rounded-md text-[11.5px] font-bold cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                    messengerTab === 'requests'
                      ? 'bg-white text-[#1877f2] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Permintaan</span>
                  {incomingRequests.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                      {incomingRequests.length}
                    </span>
                  )}
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Cari kontak..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-100 text-[12px] outline-none focus:bg-white focus:ring-1 focus:ring-[#0084ff]"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[210px] sm:max-h-[410px] overflow-y-auto flex-1">
              {filteredList.length === 0 ? (
                <div className="p-4 text-center text-[12px] text-[#65676b]">
                  {messengerTab === 'requests'
                    ? 'Tidak ada permintaan pesan masuk.'
                    : 'Tidak ada kontak ditemukan.'}
                </div>
              ) : (
                filteredList.map(({ user: f, thread }) => {
                  const lastMsg = thread?.messages[thread.messages.length - 1];
                  const isFriend = friendIds.has(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSelectedPeerId(f.id);
                        if (thread && thread.unread > 0) {
                          onMarkThreadRead?.(f.id, thread.conversationId);
                        }
                      }}
                      className={`w-full px-3 py-2.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors duration-150 ${
                        activePeer?.id === f.id
                          ? 'bg-[#e7f3ff] border-l-2 border-l-[#0084ff]'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={f.avatar}
                          alt={f.name}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200"
                        />
                        {f.isOnline && (
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#42b72a] border-2 border-white" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12.5px] font-bold text-[#1d2129] truncate">
                            {f.name}
                          </span>
                          {(thread?.unread ?? 0) > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#0084ff] text-white text-[10px] font-bold shrink-0">
                              {thread?.unread}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[11px] text-[#65676b]">
                          <span className="truncate">
                            {lastMsg
                              ? lastMsg.text
                              : isFriend
                                ? 'Teman'
                                : 'Belum berteman'}
                          </span>
                          {!isFriend && (
                            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">
                              Non-teman
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-col min-h-[380px]">
            {activePeer ? (
              <>
                <div className="px-4 py-2.5 border-b border-slate-200/80 bg-white flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={activePeer.avatar}
                      alt={activePeer.name}
                      className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate flex items-center gap-1.5">
                        <span>{activePeer.name}</span>
                        {isPeerFriend ? (
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                            Teman
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-50 text-amber-700 font-semibold">
                            Permintaan Pesan
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#42b72a] font-medium">
                        {pusherConnected ? '● Live chat aktif' : '● Terhubung'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAuthorClick(activePeer.id)}
                    className="text-[11.5px] font-semibold text-[#1877f2] hover:underline cursor-pointer shrink-0"
                  >
                    Lihat Profil
                  </button>
                </div>

                {/* Incoming Message Request Banner */}
                {isIncomingRequest && activeThread?.conversationId && (
                  <div className="px-4 py-2.5 bg-amber-50/90 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Inbox className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        <strong>{activePeer.name}</strong> belum berteman dengan Anda. Terima untuk memindahkan ke obrolan utama?
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onAcceptChatRequest?.(activeThread.conversationId!)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1877f2] hover:bg-[#166fe5] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Terima</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDeclineChatRequest?.(activeThread.conversationId!)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Tolak</span>
                      </button>
                      {!isPeerFriend && onAddFriend && (
                        <button
                          type="button"
                          onClick={() => onAddFriend(activePeer.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Tambah Teman</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Outgoing Non-Friend Notice */}
                {isOutgoingRequest && !isIncomingRequest && (
                  <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 text-[11.5px] text-slate-600 flex items-center justify-between gap-2">
                    <span>
                      Kalian belum berteman. Pesan Anda otomatis masuk ke{' '}
                      <strong>Permintaan Pesan</strong> milik {activePeer.firstName}.
                    </span>
                    {onAddFriend && (
                      <button
                        type="button"
                        onClick={() => onAddFriend(activePeer.id)}
                        className="text-[#1877f2] font-semibold hover:underline shrink-0 cursor-pointer"
                      >
                        + Tambah Teman
                      </button>
                    )}
                  </div>
                )}

                <div
                  ref={msgContainerRef}
                  className="flex-1 p-4 space-y-2.5 bg-slate-50/60 overflow-y-auto max-h-[340px]"
                >
                  {(activeThread?.messages || []).length === 0 ? (
                    <div className="h-full flex items-center justify-center text-[12.5px] text-[#65676b] py-12">
                      Mulai obrolan dengan {activePeer.firstName}...
                    </div>
                  ) : (
                    (activeThread?.messages || []).map((m) => {
                      const isMe = m.senderId === currentUser.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col animate-card-enter ${
                            isMe ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div
                            className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[13px] shadow-2xs ${
                              isMe
                                ? 'bg-[#0084ff] text-white rounded-br-xs'
                                : 'bg-white border border-slate-200/80 text-[#1d2129] rounded-bl-xs'
                            }`}
                          >
                            {m.text}
                          </div>
                          <span className="text-[10px] text-[#8d949e] mt-1 px-1">
                            {m.timeLabel}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!msgText.trim()) return;
                    onSendMessage(activePeer.id, msgText.trim());
                    setMsgText('');
                  }}
                  className="p-3 border-t border-slate-200/80 bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder={`Tulis pesan ke ${activePeer.firstName}...`}
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-full bg-slate-100 border border-transparent focus:border-[#0084ff] focus:bg-white text-[13px] transition-all outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1877f2] hover:bg-[#166fe5] active:scale-95 text-white text-[12px] font-bold transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[13px] text-[#65676b] p-6">
                Belum ada kontak untuk diajak mengobrol.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'watch') {
    return (
      <div className="space-y-3.5">
        <ViewHeader icon={<Tv className="w-5 h-5" />} iconBg="bg-[#2176ff]" title="Watch · Gaming & Live Streams" subtitle="Siaran langsung dari komunitas" badge="0 live" />
        <div className="bg-white border border-slate-200/90 rounded-xl p-8 text-center text-[12.5px] text-[#65676b]">Belum ada siaran live dari database.</div>
      </div>
    );

    /* Legacy demo stream markup is intentionally unreachable until a real
       stream collection is connected. */
    return (
      <div className="space-y-3.5">
        <ViewHeader
          icon={<Tv className="w-5 h-5" />}
          iconBg="bg-[#2176ff]"
          title="Watch · Gaming & Live Streams"
          subtitle="Siaran langsung pilihan dan sorotan komunitas"
          badge={`${GAME_STREAMS.length} live`}
        />

        {GAME_STREAMS.map((stream) => (
          <div
            key={stream.id}
            className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden transition-all duration-200 hover:shadow-md animate-card-enter"
          >
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold text-[#1d2129] truncate">
                    {stream.streamerName}
                  </div>
                  <div className="text-[11.5px] text-[#65676b] flex items-center gap-1.5 truncate">
                    <span>{stream.gameTitle}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {stream.viewers}
                    </span>
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e0245e] text-white text-[10px] font-bold tracking-wide shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenStream(stream)}
              className="relative block w-full cursor-pointer group overflow-hidden"
            >
              <img
                src={stream.thumbnail}
                alt={stream.gameTitle}
                className="w-full h-[240px] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors duration-200">
                <span className="w-13 h-13 rounded-full bg-black/70 text-white flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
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
      <div className="space-y-3.5">
        <ViewHeader
          icon={<Bookmark className="w-5 h-5" />}
          iconBg="bg-[#e83e8c]"
          title="Saved Posts"
          subtitle="Postingan yang Anda simpan dari News Feed"
          badge={`${savedPosts.length} tersimpan`}
        />

        {savedPosts.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-8 text-center space-y-2 animate-card-enter">
            <div className="w-11 h-11 rounded-full bg-pink-50 text-[#e83e8c] mx-auto flex items-center justify-center">
              <Bookmark className="w-5 h-5" />
            </div>
            <div className="text-[14px] font-bold text-[#1d2129]">
              Belum ada postingan tersimpan
            </div>
            <p className="text-[12.5px] text-[#65676b]">
              Klik menu <strong>••• → Save Post</strong> pada postingan mana saja untuk menyimpannya di sini.
            </p>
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

  if (view === 'events') {
    return (
      <div className="space-y-3.5">
        <ViewHeader icon={<CalendarDays className="w-5 h-5" />} iconBg="bg-[#ef4444]" title="Upcoming Events" subtitle="Acara yang tersimpan di database" badge="0 acara" />
        <div className="bg-white border border-slate-200/90 rounded-xl p-8 text-center text-[12.5px] text-[#65676b]">Belum ada event dari database.</div>
      </div>
    );

    /* Legacy demo event markup is intentionally unreachable until an events
       collection is connected. */
    const events = [
      {
        id: 'ev-1',
        month: 'DEC',
        day: '5',
        title: 'Valorant Bangladesh Weekend Cup',
        where: 'Online Discord & Riot Custom',
      },
      {
        id: 'ev-2',
        month: 'DEC',
        day: '12',
        title: 'Band Lost Innocence Acoustic Night',
        where: 'Dhaka Studio Stage',
      },
    ];
    return (
      <div className="space-y-3.5">
        <ViewHeader
          icon={<CalendarDays className="w-5 h-5" />}
          iconBg="bg-[#ef4444]"
          title="Upcoming Events"
          subtitle="Jadwal acara dan turnamen komunitas terdekat"
          badge={`${events.length} acara`}
        />

        <div className="space-y-2.5">
          {events.map((ev) => {
            const going = Boolean(rsvpEvents[ev.id]);
            return (
              <div
                key={ev.id}
                className="bg-white p-3.5 border border-slate-200/90 rounded-xl shadow-xs flex items-center justify-between gap-3 transition-all duration-200 hover:shadow-sm hover:-translate-y-0.5 animate-card-enter"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl border border-rose-200 bg-rose-50/70 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] font-bold text-rose-600 uppercase leading-none">
                      {ev.month}
                    </span>
                    <span className="text-[16px] font-bold text-[#1d2129] leading-tight mt-0.5">
                      {ev.day}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold text-[#1d2129] truncate">
                      {ev.title}
                    </div>
                    <div className="text-[11.5px] text-[#65676b] flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{ev.where}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRsvpEvents((prev) => ({ ...prev, [ev.id]: !prev[ev.id] }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-bold rounded-lg cursor-pointer transition-all duration-150 active:scale-95 shrink-0 ${
                    going
                      ? 'bg-[#e7f3ff] text-[#1877f2] border border-[#1877f2]/40'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {going ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Going</span>
                    </>
                  ) : (
                    <>
                      <Star className="w-3.5 h-3.5" />
                      <span>Interested</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <ViewHeader
        icon={<Clock className="w-5 h-5" />}
        iconBg="bg-[#3b82f6]"
        title="Memories"
        subtitle="Kenangan dan perjalanan aktivitas Anda di Fesnuk"
      />

      <div className="bg-gradient-to-br from-[#1877f2] via-[#3b82f6] to-[#6366f1] text-white rounded-xl shadow-sm p-6 text-center space-y-3 animate-card-enter">
        <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs mx-auto flex items-center justify-center">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-[18px] font-bold">On This Day · Fesnuk Memories</h2>
        <p className="text-[13px] text-white/90 max-w-md mx-auto">
          Anda sudah terhubung dengan <strong>{friends.length}</strong> teman di Fesnuk dan berbagi cerita bersama komunitas.
        </p>

        <div className="grid grid-cols-3 gap-2.5 pt-2 max-w-sm mx-auto">
          <div className="bg-white/15 backdrop-blur-xs rounded-lg p-2.5">
            <div className="text-[16px] font-bold">{friends.length}</div>
            <div className="text-[11px] text-white/80">Teman</div>
          </div>
          <div className="bg-white/15 backdrop-blur-xs rounded-lg p-2.5">
            <div className="text-[16px] font-bold">
              {posts.filter((p) => p.authorId === currentUser.id).length}
            </div>
            <div className="text-[11px] text-white/80">Postingan</div>
          </div>
          <div className="bg-white/15 backdrop-blur-xs rounded-lg p-2.5">
            <div className="text-[16px] font-bold">
              {posts.filter((p) => p.isSaved).length}
            </div>
            <div className="text-[11px] text-white/80">Tersimpan</div>
          </div>
        </div>
      </div>
    </div>
  );
}

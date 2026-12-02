'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ActiveView,
  AudienceType,
  ChatThread,
  FriendRequest,
  GameStream,
  NotificationItem,
  Post,
  ReactionType,
  ShortcutItem,
  User,
} from '@/lib/types';
import {
  DEMO_USERS,
  INITIAL_CHAT_THREADS,
  INITIAL_FRIEND_REQUESTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_SHORTCUTS,
} from '@/lib/seed';
import { makeAvatar, makeIllustration } from '@/lib/avatar';
import AuthPage from './AuthPage';
import TopNavbar from './TopNavbar';
import LeftSidebar from './LeftSidebar';
import RightSidebar from './RightSidebar';
import CreatePostCard from './CreatePostCard';
import PostCard from './PostCard';
import ProfileView from './ProfileView';
import SecondaryViews from './SecondaryViews';
import ChatDock from './ChatDock';

const STORAGE_KEY = 'fesnuk_app_state_v1';

const ROUTE_VIEWS: Record<string, ActiveView> = {
  feed: 'feed',
  profile: 'profile',
  watch: 'watch',
  messenger: 'messenger',
  groups: 'groups',
  pages: 'pages',
  saved: 'saved',
  events: 'events',
  memories: 'memories',
};

function getViewFromPath(pathname: string): ActiveView {
  const route = pathname.split('/')[1] || '';
  return ROUTE_VIEWS[route] || 'feed';
}

function getProfileUserIdFromPath(pathname: string): string | null {
  const [route, userId] = pathname.split('/').filter(Boolean);
  return route === 'profile' && userId ? userId : null;
}

interface PersistedState {
  currentUserId: string | null;
  users: User[];
  posts: Post[];
  friendRequests: FriendRequest[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
}

function getInitialState(): PersistedState {
  return {
    currentUserId: null,
    users: DEMO_USERS,
    posts: INITIAL_POSTS,
    friendRequests: INITIAL_FRIEND_REQUESTS,
    notifications: INITIAL_NOTIFICATIONS,
    chatThreads: INITIAL_CHAT_THREADS,
  };
}

function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') return getInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.posts)) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed storage
  }
  return getInitialState();
}

function savePersistedState(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

const emptySubscribe = () => () => {};

export default function FesnukApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="min-h-screen bg-[#e9ebee] flex items-center justify-center">
        <div className="text-[#4267b2] font-bold text-[18px]">Loading Fesnuk...</div>
      </div>
    );
  }

  return <FesnukWorkspace />;
}

function FesnukWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<PersistedState>(loadPersistedState);

  const activeView = getViewFromPath(pathname);
  const [activeGroupFilter, setActiveGroupFilter] = useState<string | null>(() =>
    typeof window === 'undefined'
      ? null
      : new URLSearchParams(window.location.search).get('group')
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [activeStreamModal, setActiveStreamModal] = useState<GameStream | null>(null);
  const [openChatIds, setOpenChatIds] = useState<string[]>([]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) || null;

  const profileUserId =
    getProfileUserIdFromPath(pathname) || currentUser?.id || 'user-ayaz';

  useEffect(() => {
    if (!currentUser && pathname !== '/' && pathname !== '/login') {
      router.replace('/login');
    } else if (currentUser && (pathname === '/' || pathname === '/login')) {
      router.replace('/feed');
    }
  }, [currentUser, pathname, router]);

  const friends = currentUser
    ? state.users.filter((u) => u.id !== currentUser.id)
    : [];

  const handleLogin = (email: string, password: string): string | null => {
    const found = state.users.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() &&
        (u.password || 'password123') === password
    );
    if (!found) {
      return 'The email or password you entered is incorrect. Try ayaz@fesnuk.com / password123.';
    }
    const nextState = { ...state, currentUserId: found.id };
    setState(nextState);
    savePersistedState(nextState);
    router.push('/feed');
    return null;
  };

  const handleSignUp = (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    birthday: string;
    gender: 'Male' | 'Female';
  }): string | null => {
    if (state.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
      return 'An account with this email already exists.';
    }
    const initials = `${payload.firstName[0] || 'F'}${payload.lastName[0] || 'U'}`;
    const newUser: User = {
      id: `user-${Date.now()}`,
      firstName: payload.firstName,
      lastName: payload.lastName,
      name: `${payload.firstName} ${payload.lastName}`,
      email: payload.email,
      password: payload.password,
      avatar: makeAvatar(initials, '#4267b2', '#1d3557', '#ffffff', 'person'),
      coverPhoto: makeIllustration(
        `Welcome, ${payload.firstName}!`,
        'Your Fesnuk Timeline',
        '#3b5998',
        '#1d3557'
      ),
      bio: `New on Fesnuk! Happy to connect with friends.`,
      work: 'Fesnuk Member',
      education: 'Add education',
      location: 'Indonesia',
      hometown: 'Add hometown',
      birthday: payload.birthday,
      gender: payload.gender,
      isOnline: true,
      friendsCount: state.users.length,
    };

    const nextState = {
      ...state,
      users: [newUser, ...state.users],
      currentUserId: newUser.id,
    };
    setState(nextState);
    savePersistedState(nextState);
    router.push('/feed');
    return null;
  };

  const handleQuickDemoLogin = (userId = 'user-ayaz') => {
    const nextState = { ...state, currentUserId: userId };
    setState(nextState);
    savePersistedState(nextState);
    router.push('/feed');
  };

  const handleLogout = () => {
    const nextState = { ...state, currentUserId: null };
    setState(nextState);
    savePersistedState(nextState);
    setOpenChatIds([]);
    setActiveGroupFilter(null);
    router.push('/login');
  };

  const handleResetDemo = () => {
    const fresh = getInitialState();
    fresh.currentUserId = 'user-ayaz';
    setState(fresh);
    savePersistedState(fresh);
    setActiveGroupFilter(null);
    setOpenChatIds([]);
    router.push('/feed');
  };

  const handleSelectView = (
    view: ActiveView,
    targetUserId?: string,
    groupFilter?: string | null
  ) => {
    const nextGroupFilter =
      groupFilter !== undefined
        ? groupFilter
        : view === 'feed'
          ? activeGroupFilter
          : null;

    if (groupFilter !== undefined) {
      setActiveGroupFilter(groupFilter);
    } else if (view !== 'feed') {
      setActiveGroupFilter(null);
    }

    const targetPath =
      view === 'profile'
        ? `/profile/${encodeURIComponent(
            targetUserId || currentUser?.id || profileUserId
          )}`
        : `/${view}`;
    const targetUrl =
      view === 'feed' && nextGroupFilter
        ? `${targetPath}?group=${encodeURIComponent(nextGroupFilter)}`
        : targetPath;
    const currentGroupFilter =
      typeof window === 'undefined'
        ? null
        : new URLSearchParams(window.location.search).get('group');
    if (
      pathname !== targetPath ||
      (view === 'feed' && currentGroupFilter !== nextGroupFilter)
    ) {
      router.push(targetUrl);
    }
  };

  const handleCreatePost = (payload: {
    text: string;
    image?: string;
    feeling?: string;
    taggedFriends?: string[];
    audience: AudienceType;
  }) => {
    if (!currentUser) return;
    const newPost: Post = {
      id: `post-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      groupName: activeGroupFilter || undefined,
      feeling: payload.feeling,
      taggedFriends: payload.taggedFriends,
      audience: payload.audience,
      createdAtLabel: 'Just now',
      text: payload.text,
      image: payload.image,
      reactions: { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
      myReaction: null,
      comments: [],
      shares: 0,
    };
    setState((prev) => ({ ...prev, posts: [newPost, ...prev.posts] }));
  };

  const handleReact = (postId: string, reaction: ReactionType) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => {
        if (post.id !== postId) return post;
        const nextReactions = { ...post.reactions };
        let nextMyReaction: ReactionType | null = reaction;

        if (post.myReaction === reaction) {
          nextReactions[reaction] = Math.max(0, nextReactions[reaction] - 1);
          nextMyReaction = null;
        } else {
          if (post.myReaction) {
            nextReactions[post.myReaction] = Math.max(
              0,
              nextReactions[post.myReaction] - 1
            );
          }
          nextReactions[reaction] = (nextReactions[reaction] || 0) + 1;
        }

        return {
          ...post,
          reactions: nextReactions,
          myReaction: nextMyReaction,
        };
      }),
    }));
  };

  const handleComment = (postId: string, text: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c-${Date.now()}`,
                  authorId: currentUser.id,
                  authorName: currentUser.name,
                  authorAvatar: currentUser.avatar,
                  text,
                  createdAtLabel: 'Just now',
                  likes: 0,
                },
              ],
            }
          : p
      ),
    }));
  };

  const handleToggleCommentLike = (postId: string, commentId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId
                  ? {
                      ...c,
                      likedByMe: !c.likedByMe,
                      likes: c.likedByMe ? Math.max(0, c.likes - 1) : c.likes + 1,
                    }
                  : c
              ),
            }
          : p
      ),
    }));
  };

  const handleShare = (postId: string) => {
    if (!currentUser) return;
    const original = state.posts.find((p) => p.id === postId);
    if (!original) return;

    const sharedPost: Post = {
      id: `post-share-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      audience: 'Public',
      createdAtLabel: 'Just now',
      text: '',
      sharedFrom: {
        authorName: original.authorName,
        text: original.text,
        image: original.image,
      },
      reactions: { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
      myReaction: null,
      comments: [],
      shares: 0,
    };

    setState((prev) => ({
      ...prev,
      posts: [
        sharedPost,
        ...prev.posts.map((p) =>
          p.id === postId ? { ...p, shares: p.shares + 1 } : p
        ),
      ],
    }));
  };

  const handleToggleSave = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, isSaved: !p.isSaved } : p
      ),
    }));
  };

  const handleDeletePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
  };

  const handleAcceptFriendRequest = (id: string) => {
    const req = state.friendRequests.find((r) => r.id === id);
    if (!req) return;
    const newFriend: User = {
      id: req.userId,
      firstName: req.name.split(' ')[0],
      lastName: req.name.split(' ').slice(1).join(' ') || 'Friend',
      name: req.name,
      email: `${req.userId}@fesnuk.com`,
      avatar: req.avatar,
      coverPhoto: makeIllustration(req.name, 'Connected on Fesnuk', '#3b5998', '#1d3557'),
      bio: 'Friends on Fesnuk!',
      work: 'Fesnuk Member',
      education: 'University',
      location: 'Dhaka',
      hometown: 'Dhaka',
      birthday: 'April 10, 1999',
      gender: 'Male',
      isOnline: true,
      friendsCount: 210,
    };
    setState((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.filter((r) => r.id !== id),
      users: prev.users.some((u) => u.id === newFriend.id)
        ? prev.users
        : [...prev.users, newFriend],
    }));
  };

  const handleDeclineFriendRequest = (id: string) => {
    setState((prev) => ({
      ...prev,
      friendRequests: prev.friendRequests.filter((r) => r.id !== id),
    }));
  };

  const handleMarkNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  };

  const handleOpenChat = (userId: string) => {
    setOpenChatIds((prev) =>
      prev.includes(userId) ? prev : [...prev, userId].slice(-2)
    );
    setState((prev) => ({
      ...prev,
      chatThreads: prev.chatThreads.map((t) =>
        t.userId === userId ? { ...t, unread: 0 } : t
      ),
    }));
  };

  const handleCloseChat = (userId: string) => {
    setOpenChatIds((prev) => prev.filter((id) => id !== userId));
  };

  const handleSendMessage = (peerId: string, text: string) => {
    if (!currentUser) return;
    const msgId = `m-${Date.now()}`;
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setState((prev) => {
      const exists = prev.chatThreads.some((t) => t.userId === peerId);
      const newMsg = { id: msgId, senderId: currentUser.id, text, timeLabel };
      const nextThreads = exists
        ? prev.chatThreads.map((t) =>
            t.userId === peerId
              ? { ...t, unread: 0, messages: [...t.messages, newMsg] }
              : t
          )
        : [
            ...prev.chatThreads,
            { userId: peerId, unread: 0, messages: [newMsg] },
          ];
      return { ...prev, chatThreads: nextThreads };
    });

    // Friendly simulated reply
    setTimeout(() => {
      const replyText = text.toLowerCase().includes('valorant') || text.toLowerCase().includes('game')
        ? 'Let’s squad up! Sending lobby invite shortly 🎮'
        : 'Got it! Sounds awesome 👍';
      const replyTime = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setState((prev) => ({
        ...prev,
        chatThreads: prev.chatThreads.map((t) =>
          t.userId === peerId
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `m-reply-${Date.now()}`,
                    senderId: peerId,
                    text: replyText,
                    timeLabel: replyTime,
                  },
                ],
              }
            : t
        ),
      }));
    }, 900);
  };

  const handleSendBirthdayWish = (message: string) => {
    if (!currentUser) return;
    const wishPost: Post = {
      id: `post-bday-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      groupName: "Sojol Sojol's Timeline",
      audience: 'Friends',
      createdAtLabel: 'Just now',
      text: message,
      reactions: { like: 1, love: 1, haha: 0, wow: 0, sad: 0, angry: 0 },
      myReaction: null,
      comments: [],
      shares: 0,
    };
    setState((prev) => ({ ...prev, posts: [wishPost, ...prev.posts] }));
  };

  const handleUpdateBio = (bio: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, bio } : u
      ),
    }));
  };

  if (!currentUser) {
    return (
      <AuthPage
        users={state.users}
        onLogin={handleLogin}
        onSignUp={handleSignUp}
        onQuickDemoLogin={handleQuickDemoLogin}
      />
    );
  }

  const filteredPosts = state.posts.filter((p) => {
    const matchesSearch =
      !searchQuery.trim() ||
      p.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.groupName || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGroup =
      !activeGroupFilter ||
      (p.groupName || '').toLowerCase().includes(activeGroupFilter.toLowerCase());
    return matchesSearch && matchesGroup;
  });

  const viewedProfileUser =
    state.users.find((u) => u.id === profileUserId) || currentUser;

  const shortcuts: ShortcutItem[] = INITIAL_SHORTCUTS;

  return (
    <div className="min-h-screen bg-[#e9ebee] text-[#1d2129] font-sans pb-12">
      <TopNavbar
        currentUser={currentUser}
        users={state.users}
        posts={state.posts}
        shortcuts={shortcuts}
        friendRequests={state.friendRequests}
        notifications={state.notifications}
        chatThreads={state.chatThreads}
        activeView={activeView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectView={handleSelectView}
        onOpenCreatePost={() => setIsCreatePostOpen(true)}
        onAcceptFriendRequest={handleAcceptFriendRequest}
        onDeclineFriendRequest={handleDeclineFriendRequest}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onOpenChat={handleOpenChat}
        onSwitchUser={(id) => {
          setState((prev) => ({ ...prev, currentUserId: id }));
          if (activeView === 'profile') {
            handleSelectView('profile', id);
          }
        }}
        onLogout={handleLogout}
        onResetDemo={handleResetDemo}
      />

      {/* 3-Column Classic Facebook Shell */}
      <main className="max-w-[1060px] mx-auto px-2 sm:px-3 pt-3 flex items-start justify-center gap-3.5">
        <LeftSidebar
          currentUser={currentUser}
          shortcuts={shortcuts}
          activeView={activeView}
          activeGroupFilter={activeGroupFilter}
          onSelectView={handleSelectView}
        />

        {/* Center Column */}
        <section className="flex-1 min-w-0 max-w-[540px] space-y-3">
          {activeView === 'feed' && (
            <>
              {activeGroupFilter && (
                <div className="bg-white border border-[#dddfe2] rounded-[3px] px-3 py-2 flex items-center justify-between text-[13px]">
                  <span>
                    Filtering posts in{' '}
                    <strong className="text-[#365899]">{activeGroupFilter}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectView('feed', undefined, null)}
                    className="text-[12px] text-[#365899] hover:underline font-semibold cursor-pointer"
                  >
                    Show All Feed
                  </button>
                </div>
              )}

              <CreatePostCard
                currentUser={currentUser}
                friends={friends}
                isModalOpen={isCreatePostOpen}
                onOpenModal={() => setIsCreatePostOpen(true)}
                onCloseModal={() => setIsCreatePostOpen(false)}
                onCreatePost={handleCreatePost}
              />

              {filteredPosts.length === 0 ? (
                <div className="bg-white border border-[#dddfe2] rounded-[3px] p-6 text-center text-[13px] text-[#606770]">
                  No posts match your current filter.
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    onReact={handleReact}
                    onComment={handleComment}
                    onToggleCommentLike={handleToggleCommentLike}
                    onShare={handleShare}
                    onToggleSave={handleToggleSave}
                    onDeletePost={handleDeletePost}
                    onAuthorClick={(uid) => handleSelectView('profile', uid)}
                    onGroupClick={(gName) => handleSelectView('feed', undefined, gName)}
                  />
                ))
              )}
            </>
          )}

          {activeView === 'profile' && (
            <ProfileView
              profileUser={viewedProfileUser}
              currentUser={currentUser}
              allUsers={state.users}
              posts={state.posts}
              onUpdateBio={handleUpdateBio}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenChat={handleOpenChat}
              onOpenCreatePost={() => {
                handleSelectView('feed');
                setIsCreatePostOpen(true);
              }}
            />
          )}

          {activeView !== 'feed' && activeView !== 'profile' && (
            <SecondaryViews
              view={activeView}
              currentUser={currentUser}
              friends={friends}
              posts={state.posts}
              shortcuts={shortcuts}
              threads={state.chatThreads}
              onSendMessage={handleSendMessage}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onSelectGroupFeed={(gName) => handleSelectView('feed', undefined, gName)}
              onOpenStream={(stream) => setActiveStreamModal(stream)}
            />
          )}
        </section>

        <RightSidebar
          onSendBirthdayWish={handleSendBirthdayWish}
          onOpenStream={(stream) => setActiveStreamModal(stream)}
          onOpenPages={() => handleSelectView('pages')}
        />
      </main>

      {/* Bottom-Right Floating Chat Bar + Windows */}
      <ChatDock
        currentUser={currentUser}
        friends={friends}
        threads={state.chatThreads}
        openChatIds={openChatIds}
        onOpenChat={handleOpenChat}
        onCloseChat={handleCloseChat}
        onSendMessage={handleSendMessage}
      />

      {/* Live Gaming Stream Modal */}
      {activeStreamModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-[540px] bg-[#18191a] text-white rounded-[6px] border border-[#3e4042] shadow-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#3e4042] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded-[2px] bg-[#e0245e] text-white text-[10px] font-bold">
                  LIVE
                </span>
                <span className="font-bold text-[14px]">
                  {activeStreamModal.streamerName} · {activeStreamModal.gameTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveStreamModal(null)}
                className="text-white/80 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="relative">
              <img
                src={activeStreamModal.thumbnail}
                alt={activeStreamModal.gameTitle}
                className="w-full h-[290px] object-cover"
              />
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-[12px]">
                👁 {activeStreamModal.viewers} watching now
              </div>
            </div>
            <div className="p-3 bg-[#242526] flex items-center justify-between text-[12px]">
              <div className="flex items-center gap-2">
                <img
                  src={activeStreamModal.streamerAvatar}
                  alt={activeStreamModal.streamerName}
                  className="w-8 h-8 rounded-full object-cover"
                />
                <span>
                  Streaming <strong>{activeStreamModal.gameTitle}</strong> on Fesnuk Gaming
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveStreamModal(null)}
                className="px-3 py-1 rounded-[3px] bg-[#4267b2] hover:bg-[#365899] font-bold cursor-pointer"
              >
                Follow Streamer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Pusher from 'pusher-js';
import {
  ActiveView,
  AudienceType,
  ChatMessage,
  ChatThread,
  FriendRequest,
  FriendsOverviewPayload,
  GameStream,
  NotificationItem,
  Post,
  PusherClientConfig,
  ReactionType,
  ShortcutItem,
  User,
} from '@/lib/types';
import {
} from '@/lib/seed';
import { makeIllustration } from '@/lib/avatar';
import AuthPage from './AuthPage';
import TopNavbar from './TopNavbar';
import LeftSidebar from './LeftSidebar';
import RightSidebar from './RightSidebar';
import CreatePostCard from './CreatePostCard';
import PostCard from './PostCard';
import ProfileView from './ProfileView';
import FriendsView from './FriendsView';
import PagesView from './PagesView';
import GroupsView from './GroupsView';
import MarketplaceView from './MarketplaceView';
import SecondaryViews from './SecondaryViews';
import ChatDock from './ChatDock';
import FesnukLoadingSkeleton from './FesnukLoadingSkeleton';

const STORAGE_KEY = 'fesnuk_app_state_v2';

const ROUTE_VIEWS: Record<string, ActiveView> = {
  feed: 'feed',
  profile: 'profile',
  friends: 'friends',
  watch: 'watch',
  messenger: 'messenger',
  groups: 'groups',
  pages: 'pages',
  marketplace: 'marketplace',
  saved: 'saved',
  events: 'events',
  memories: 'memories',
};

function getProfileIdentifierFromPath(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 1) {
    let first = segments[0];
    try {
      first = decodeURIComponent(first);
    } catch {
      // Keep raw segment
    }
    if (first.startsWith('@') && first.length > 1) {
      return first.slice(1);
    }
  }
  if (segments[0] === 'profile' && segments[1]) {
    try {
      return decodeURIComponent(segments[1]);
    } catch {
      return segments[1];
    }
  }
  return null;
}

function getViewFromPath(pathname: string): ActiveView {
  if (getProfileIdentifierFromPath(pathname)) {
    return 'profile';
  }
  const route = pathname.split('/')[1] || '';
  return ROUTE_VIEWS[route] || 'feed';
}

function findUserByIdentifier(
  ident: string | null | undefined,
  usersList: User[],
  currentUser: User | null
): User | null {
  if (!ident) return null;
  const lower = ident.toLowerCase();
  if (
    currentUser &&
    (currentUser.id === ident || currentUser.username?.toLowerCase() === lower)
  ) {
    return currentUser;
  }
  return (
    usersList.find(
      (u) => u.id === ident || u.username?.toLowerCase() === lower
    ) || null
  );
}

function buildProfilePermalink(
  targetId: string | undefined,
  usersList: User[],
  currentUser: User | null
): string {
  const resolved = findUserByIdentifier(targetId, usersList, currentUser) || currentUser;
  if (resolved?.username) {
    return `/@${encodeURIComponent(resolved.username)}`;
  }
  return `/profile/${encodeURIComponent(resolved?.id || targetId || '')}`;
}

interface PersistedState {
  users: User[];
  posts: Post[];
  friendRequests: FriendRequest[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
}

function getInitialState(): PersistedState {
  return {
    users: [],
    posts: [],
    friendRequests: [],
    notifications: [],
    chatThreads: [],
  };
}

function mergeUsersWithSeed(dbUsers: User[], existingUsers: User[]): User[] {
  const result: User[] = [];
  const seenIds = new Set<string>();
  const seenEmails = new Set<string>();

  for (const u of [...dbUsers, ...existingUsers]) {
    const idKey = u.id;
    const emailKey = u.email.toLowerCase();
    if (seenIds.has(idKey) || seenEmails.has(emailKey)) continue;
    seenIds.add(idKey);
    seenEmails.add(emailKey);
    result.push(u);
  }
  return result;
}

function mergePostsWithMongo(mongoPosts: Post[], existingPosts: Post[]): Post[] {
  const seenIds = new Set<string>();
  const merged: Post[] = [];
  for (const p of mongoPosts) {
    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      merged.push(p);
    }
  }
  for (const p of existingPosts) {
    if (!seenIds.has(p.id) && !p.id.startsWith('temp-')) {
      seenIds.add(p.id);
      merged.push(p);
    }
  }
  return merged;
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
    return <FesnukLoadingSkeleton />;
  }

  return <FesnukWorkspace />;
}

function FesnukWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<PersistedState>(loadPersistedState);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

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
  const [friendsOverview, setFriendsOverview] =
    useState<FriendsOverviewPayload | null>(null);
  const [friendActionBusyId, setFriendActionBusyId] = useState<string | null>(
    null
  );
  const [pusherConnected, setPusherConnected] = useState(false);
  const [liveBanner, setLiveBanner] = useState<{
    title: string;
    body: string;
    avatar?: string;
  } | null>(null);

  const applyFriendsOverview = (data: FriendsOverviewPayload) => {
    setFriendsOverview(data);
    setCurrentUser((prev) =>
      prev ? { ...prev, friendsCount: data.friends.length } : prev
    );
    const mappedIncoming: FriendRequest[] = data.incomingRequests.map((r) => ({
      id: r.friendshipId,
      userId: r.user.id,
      name: r.user.name,
      avatar: r.user.avatar,
      mutualFriends: r.mutualCount,
      timeAgo: r.createdAtLabel,
    }));
    setState((prev) => ({
      ...prev,
      users: mergeUsersWithSeed(data.allUsers, prev.users),
      friendRequests: mappedIncoming,
    }));
  };

  const refreshMongoFriends = () => {
    fetch('/api/friends', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: FriendsOverviewPayload | null) => {
        if (data?.friends) {
          applyFriendsOverview(data);
        }
      })
      .catch(() => {});
  };

  const refreshMongoChatAndNotifs = () => {
    fetch('/api/chat', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { threads?: ChatThread[] } | null) => {
        if (Array.isArray(data?.threads)) {
          const nextThreads = data.threads;
          setState((prev) => ({
            ...prev,
            chatThreads: nextThreads,
          }));
        }
      })
      .catch(() => {});

    fetch('/api/notifications', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { notifications?: NotificationItem[] } | null) => {
        if (Array.isArray(data?.notifications)) {
          const nextNotifs = data.notifications;
          setState((prev) => ({
            ...prev,
            notifications: nextNotifs,
          }));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { user?: User | null; dbUsers?: User[] }) => {
        if (!active) return;
        const dbUsers = Array.isArray(data.dbUsers) ? data.dbUsers : [];
        const authedUser = data.user ?? null;
        setCurrentUser(authedUser);
        setState((prev) => ({
          ...prev,
          users: mergeUsersWithSeed(
            authedUser ? [authedUser, ...dbUsers] : dbUsers,
            prev.users
          ),
        }));
        setAuthChecked(true);

        if (authedUser) {
          fetch('/api/posts', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((postData: { posts?: Post[] } | null) => {
              if (!active || !Array.isArray(postData?.posts)) return;
              setState((prev) => ({
                ...prev,
                posts: mergePostsWithMongo(postData.posts || [], prev.posts),
              }));
            })
            .catch(() => {});

          fetch('/api/friends', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((friendsData: FriendsOverviewPayload | null) => {
              if (!active || !friendsData?.friends) return;
              applyFriendsOverview(friendsData);
            })
            .catch(() => {});

          fetch('/api/chat', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((chatData: { threads?: ChatThread[] } | null) => {
              if (!active || !Array.isArray(chatData?.threads)) return;
              setState((prev) => ({
                ...prev,
                chatThreads: chatData.threads || [],
              }));
            })
            .catch(() => {});

          fetch('/api/notifications', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((notifData: { notifications?: NotificationItem[] } | null) => {
              if (!active || !Array.isArray(notifData?.notifications)) return;
              setState((prev) => ({
                ...prev,
                notifications: notifData.notifications || [],
              }));
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const profileIdentifier =
    getProfileIdentifierFromPath(pathname) || currentUser?.id || 'user-ayaz';

  useEffect(() => {
    if (!authChecked) return;
    if (!currentUser && pathname !== '/' && pathname !== '/login') {
      router.replace('/login');
    } else if (currentUser && (pathname === '/' || pathname === '/login')) {
      router.replace('/feed');
    } else if (
      currentUser?.username &&
      (pathname === '/profile' ||
        pathname === `/profile/${encodeURIComponent(currentUser.id)}`)
    ) {
      router.replace(`/@${encodeURIComponent(currentUser.username)}`);
    }
  }, [authChecked, currentUser, pathname, router]);

  useEffect(() => {
    const ident = getProfileIdentifierFromPath(pathname);
    if (!authChecked || !currentUser || !ident) return;
    const alreadyKnown = findUserByIdentifier(ident, state.users, currentUser);
    if (alreadyKnown) return;

    let active = true;
    fetch(`/api/profile/lookup?username=${encodeURIComponent(ident)}`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: User | null } | null) => {
        if (!active || !data?.user) return;
        const foundUser = data.user;
        setState((prev) => ({
          ...prev,
          users: mergeUsersWithSeed([foundUser], prev.users),
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [authChecked, currentUser, pathname, state.users]);

  const currentUserUuid = currentUser?.id ?? null;

  // Real-time Pusher subscription for live chat & notifications
  useEffect(() => {
    if (!currentUserUuid) return;
    let cancelled = false;
    const clients: Pusher[] = [];
    let bannerTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerBanner = (title: string, body: string, avatar?: string) => {
      setLiveBanner({ title, body, avatar });
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => setLiveBanner(null), 4000);
    };

    fetch('/api/pusher/config', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { configs?: PusherClientConfig[] } | null) => {
        if (cancelled || !Array.isArray(data?.configs) || data.configs.length === 0) {
          return;
        }
        const channelName = `fesnuk-user-${currentUserUuid}`;

        for (const cfg of data.configs) {
          const client = new Pusher(cfg.key, { cluster: cfg.cluster });
          client.connection.bind('connected', () => {
            if (!cancelled) setPusherConnected(true);
          });
          const channel = client.subscribe(channelName);

          channel.bind(
            'chat:message',
            (payload: {
              conversationId?: string;
              senderId: string;
              sender?: User;
              status: 'active' | 'request';
              initiatorId?: string;
              isFriend?: boolean;
              message: ChatMessage;
              thread?: ChatThread;
            }) => {
              if (cancelled || !payload?.message) return;
              const incomingThread = payload.thread;
              setState((prev) => {
                const usersUpdated = payload.sender
                  ? mergeUsersWithSeed([payload.sender], prev.users)
                  : prev.users;
                const existing = prev.chatThreads.find(
                  (t) => t.userId === payload.senderId
                );
                let nextThreads: ChatThread[];
                if (existing) {
                  const hasMsg = existing.messages.some(
                    (m) => m.id === payload.message.id
                  );
                  nextThreads = prev.chatThreads.map((t) =>
                    t.userId === payload.senderId
                      ? {
                          ...t,
                          conversationId:
                            payload.conversationId || t.conversationId,
                          status: payload.status || t.status,
                          initiatorId: payload.initiatorId || t.initiatorId,
                          isFriend:
                            payload.isFriend !== undefined
                              ? payload.isFriend
                              : t.isFriend,
                          peer: payload.sender || t.peer,
                          unread: hasMsg ? t.unread : t.unread + 1,
                          messages: hasMsg
                            ? t.messages
                            : [...t.messages, payload.message],
                        }
                      : t
                  );
                } else if (incomingThread) {
                  nextThreads = [incomingThread, ...prev.chatThreads];
                } else {
                  nextThreads = [
                    {
                      conversationId: payload.conversationId,
                      userId: payload.senderId,
                      peer: payload.sender,
                      status: payload.status,
                      initiatorId: payload.initiatorId,
                      isFriend: payload.isFriend,
                      unread: 1,
                      messages: [payload.message],
                    },
                    ...prev.chatThreads,
                  ];
                }
                return {
                  ...prev,
                  users: usersUpdated,
                  chatThreads: nextThreads,
                };
              });

              if (payload.sender) {
                triggerBanner(
                  payload.status === 'request'
                    ? `Permintaan Pesan dari ${payload.sender.name}`
                    : payload.sender.name,
                  payload.message.text,
                  payload.sender.avatar
                );
              }
            }
          );

          channel.bind(
            'chat:accepted',
            (payload: { conversationId?: string }) => {
              if (cancelled || !payload?.conversationId) return;
              setState((prev) => ({
                ...prev,
                chatThreads: prev.chatThreads.map((t) =>
                  t.conversationId === payload.conversationId
                    ? { ...t, status: 'active' }
                    : t
                ),
              }));
            }
          );

          channel.bind('notification:new', (notif: NotificationItem) => {
            if (cancelled || !notif?.id) return;
            setState((prev) => ({
              ...prev,
              notifications: prev.notifications.some((n) => n.id === notif.id)
                ? prev.notifications
                : [notif, ...prev.notifications],
            }));
            triggerBanner(notif.actorName, notif.text, notif.actorAvatar);
          });

          channel.bind('friends:updated', () => {
            if (!cancelled) refreshMongoFriends();
          });

          clients.push(client);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (bannerTimer) clearTimeout(bannerTimer);
      for (const c of clients) {
        try {
          c.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
    };
  }, [currentUserUuid]);

  const friends = friendsOverview?.friends.map((connection) => connection.user) || [];

  const handleLogin = async (
    identifier: string,
    password: string,
    keepLoggedIn: boolean
  ): Promise<string | null> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, keepLoggedIn }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        return data.error || 'Failed to sign in.';
      }
      const loggedInUser = data.user;
      setCurrentUser(loggedInUser);
      setState((prev) => ({
        ...prev,
        users: mergeUsersWithSeed([loggedInUser], prev.users),
      }));
      fetch('/api/posts', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((postData: { posts?: Post[] } | null) => {
          if (!Array.isArray(postData?.posts)) return;
          setState((prev) => ({
            ...prev,
            posts: mergePostsWithMongo(postData.posts || [], prev.posts),
          }));
        })
        .catch(() => {});
      refreshMongoFriends();
      refreshMongoChatAndNotifs();
      router.push('/feed');
      return null;
    } catch {
      return 'Network error while signing in. Please try again.';
    }
  };

  const handleSignUp = async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    birthMonth: string;
    birthDay: string;
    birthYear: string;
    gender: 'male' | 'female';
  }): Promise<string | null> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        return data.error || 'Failed to create account.';
      }
      const newUser = data.user;
      setCurrentUser(newUser);
      setState((prev) => ({
        ...prev,
        users: mergeUsersWithSeed([newUser], prev.users),
      }));
      refreshMongoFriends();
      refreshMongoChatAndNotifs();
      router.push('/feed');
      return null;
    } catch {
      return 'Network error while creating account. Please try again.';
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setCurrentUser(null);
    setOpenChatIds([]);
    setActiveGroupFilter(null);
    router.push('/login');
  };

  const handleSetupServer = () => {
    router.push('/server');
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
        ? buildProfilePermalink(
            targetUserId || currentUser?.id || profileIdentifier,
            state.users,
            currentUser
          )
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

  const handleCreatePost = async (payload: {
    text: string;
    image?: string;
    feeling?: string;
    taggedFriends?: string[];
    audience: AudienceType;
  }) => {
    if (!currentUser) return;
    const tempId = `temp-post-${Date.now()}`;
    const optimisticPost: Post = {
      id: tempId,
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
    setState((prev) => ({ ...prev, posts: [optimisticPost, ...prev.posts] }));

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          groupName: activeGroupFilter || undefined,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { post?: Post };
        if (data.post) {
          const savedPost = data.post;
          setState((prev) => ({
            ...prev,
            posts: prev.posts.map((p) => (p.id === tempId ? savedPost : p)),
          }));
        }
      }
    } catch {
      // Keep optimistic post if offline
    }
  };

  const handleReact = async (postId: string, reaction: ReactionType) => {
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

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction }),
      });
      if (res.ok) {
        const data = (await res.json()) as { post?: Post };
        if (data.post) {
          const updated = data.post;
          setState((prev) => ({
            ...prev,
            posts: prev.posts.map((p) => (p.id === postId ? updated : p)),
          }));
        }
      }
    } catch {
      // Keep optimistic state on transient error
    }
  };

  const handleComment = async (postId: string, text: string) => {
    if (!currentUser) return;
    const tempCommentId = `temp-c-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: tempCommentId,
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

    try {
      const res = await fetch(
        `/api/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { post?: Post };
        if (data.post) {
          const updated = data.post;
          setState((prev) => ({
            ...prev,
            posts: prev.posts.map((p) => (p.id === postId ? updated : p)),
          }));
        }
      }
    } catch {
      // Keep optimistic state
    }
  };

  const handleToggleCommentLike = async (postId: string, commentId: string) => {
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

    try {
      const res = await fetch(
        `/api/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ commentId }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { post?: Post };
        if (data.post) {
          const updated = data.post;
          setState((prev) => ({
            ...prev,
            posts: prev.posts.map((p) => (p.id === postId ? updated : p)),
          }));
        }
      }
    } catch {
      // Keep optimistic state
    }
  };

  const handleShare = async (postId: string) => {
    if (!currentUser) return;
    const original = state.posts.find((p) => p.id === postId);
    if (!original) return;

    const tempShareId = `temp-share-${Date.now()}`;
    const optimisticSharedPost: Post = {
      id: tempShareId,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorAvatar: currentUser.avatar,
      audience: 'Public',
      createdAtLabel: 'Just now',
      text: '',
      sharedFrom: original.sharedFrom || {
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
        optimisticSharedPost,
        ...prev.posts.map((p) =>
          p.id === postId ? { ...p, shares: p.shares + 1 } : p
        ),
      ],
    }));

    try {
      const res = await fetch(
        `/api/posts/${encodeURIComponent(postId)}/share`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fallbackOriginal: {
              authorName: original.authorName,
              text: original.text,
              image: original.image,
            },
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          sharedPost?: Post;
          originalShares?: number | null;
        };
        setState((prev) => ({
          ...prev,
          posts: prev.posts.map((p) => {
            if (p.id === tempShareId && data.sharedPost) return data.sharedPost;
            if (
              p.id === postId &&
              typeof data.originalShares === 'number'
            ) {
              return { ...p, shares: data.originalShares };
            }
            return p;
          }),
        }));
      }
    } catch {
      // Keep optimistic state
    }
  };

  const handleToggleSave = async (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, isSaved: !p.isSaved } : p
      ),
    }));

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
        method: 'PATCH',
      });
      if (res.ok) {
        const data = (await res.json()) as { post?: Post };
        if (data.post) {
          const updated = data.post;
          setState((prev) => ({
            ...prev,
            posts: prev.posts.map((p) => (p.id === postId ? updated : p)),
          }));
        }
      }
    } catch {
      // Keep optimistic state
    }
  };

  const handleDeletePost = async (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));

    try {
      await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
      });
    } catch {
      // Keep optimistic deletion
    }
  };

  const handleAddFriend = async (targetUserId: string) => {
    setFriendActionBusyId(targetUserId);
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUserId }),
      });
      if (res.ok) {
        const data = (await res.json()) as FriendsOverviewPayload;
        applyFriendsOverview(data);
      }
    } catch {
      // Ignore transient error
    } finally {
      setFriendActionBusyId(null);
    }
  };

  const handleConfirmFriend = async (
    friendshipIdOrTargetId: string,
    isTargetId = false
  ) => {
    setFriendActionBusyId(friendshipIdOrTargetId);
    try {
      const res = await fetch('/api/friends', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isTargetId
            ? { targetUserId: friendshipIdOrTargetId }
            : { friendshipId: friendshipIdOrTargetId }
        ),
      });
      if (res.ok) {
        const data = (await res.json()) as FriendsOverviewPayload;
        applyFriendsOverview(data);
      }
    } catch {
      // Ignore transient error
    } finally {
      setFriendActionBusyId(null);
    }
  };

  const handleRemoveFriend = async (
    friendshipIdOrTargetId: string,
    isTargetId = false
  ) => {
    setFriendActionBusyId(friendshipIdOrTargetId);
    try {
      const param = isTargetId
        ? `targetUserId=${encodeURIComponent(friendshipIdOrTargetId)}`
        : `friendshipId=${encodeURIComponent(friendshipIdOrTargetId)}`;
      const res = await fetch(`/api/friends?${param}`, { method: 'DELETE' });
      if (res.ok) {
        const data = (await res.json()) as FriendsOverviewPayload;
        applyFriendsOverview(data);
      }
    } catch {
      // Ignore transient error
    } finally {
      setFriendActionBusyId(null);
    }
  };

  const handleAcceptFriendRequest = async (id: string) => {
    if (id.startsWith('fr-')) {
      await handleConfirmFriend(id);
      return;
    }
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

  const handleDeclineFriendRequest = async (id: string) => {
    if (id.startsWith('fr-')) {
      await handleRemoveFriend(id);
      return;
    }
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
    fetch('/api/notifications', { method: 'PATCH' }).catch(() => {});
  };

  const handleMarkThreadRead = (peerId: string, conversationId?: string) => {
    setState((prev) => ({
      ...prev,
      chatThreads: prev.chatThreads.map((t) =>
        t.userId === peerId ? { ...t, unread: 0 } : t
      ),
    }));
    if (conversationId) {
      fetch('/api/chat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, action: 'read' }),
      }).catch(() => {});
    }
  };

  const handleAcceptChatRequest = async (conversationId: string) => {
    try {
      const res = await fetch('/api/chat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, action: 'accept' }),
      });
      if (res.ok) {
        const data = (await res.json()) as { thread?: ChatThread };
        if (data.thread) {
          const accepted = data.thread;
          setState((prev) => ({
            ...prev,
            chatThreads: prev.chatThreads.map((t) =>
              t.conversationId === conversationId ? accepted : t
            ),
          }));
        }
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleDeclineChatRequest = async (conversationId: string) => {
    setState((prev) => ({
      ...prev,
      chatThreads: prev.chatThreads.filter(
        (t) => t.conversationId !== conversationId
      ),
    }));
    try {
      await fetch(
        `/api/chat?conversationId=${encodeURIComponent(conversationId)}`,
        { method: 'DELETE' }
      );
    } catch {
      // Ignore transient error
    }
  };

  const handleOpenChat = (userId: string) => {
    setOpenChatIds((prev) =>
      prev.includes(userId) ? prev : [...prev, userId].slice(-2)
    );
    const existing = state.chatThreads.find((t) => t.userId === userId);
    handleMarkThreadRead(userId, existing?.conversationId);
  };

  const handleCloseChat = (userId: string) => {
    setOpenChatIds((prev) => prev.filter((id) => id !== userId));
  };

  const handleSendMessage = async (peerId: string, text: string) => {
    if (!currentUser) return;
    const tempMsgId = `temp-m-${Date.now()}`;
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const isPeerFriend = Boolean(
      friendsOverview?.friends.some((f) => f.user.id === peerId)
    );

    setState((prev) => {
      const exists = prev.chatThreads.some((t) => t.userId === peerId);
      const newMsg = {
        id: tempMsgId,
        senderId: currentUser.id,
        text,
        timeLabel,
      };
      const nextThreads = exists
        ? prev.chatThreads.map((t) =>
            t.userId === peerId
              ? { ...t, unread: 0, messages: [...t.messages, newMsg] }
              : t
          )
        : [
            {
              userId: peerId,
              peer: prev.users.find((u) => u.id === peerId),
              status: isPeerFriend ? ('active' as const) : ('request' as const),
              initiatorId: currentUser.id,
              isFriend: isPeerFriend,
              unread: 0,
              messages: [newMsg],
            },
            ...prev.chatThreads,
          ];
      return { ...prev, chatThreads: nextThreads };
    });

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ peerId, text }),
      });
      if (res.ok) {
        const data = (await res.json()) as { thread?: ChatThread };
        if (data.thread) {
          const savedThread = data.thread;
          setState((prev) => ({
            ...prev,
            chatThreads: prev.chatThreads.some((t) => t.userId === peerId)
              ? prev.chatThreads.map((t) =>
                  t.userId === peerId ? savedThread : t
                )
              : [savedThread, ...prev.chatThreads],
          }));
        }
      }
    } catch {
      // Keep optimistic message if offline
    }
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

  const applyUpdatedUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setState((prev) => ({
      ...prev,
      users: mergeUsersWithSeed([updatedUser], prev.users),
      posts: prev.posts.map((p) =>
        p.authorId === updatedUser.id
          ? { ...p, authorName: updatedUser.name, authorAvatar: updatedUser.avatar }
          : p
      ),
    }));
    if (activeView === 'profile' && updatedUser.username) {
      const currentIdent = getProfileIdentifierFromPath(pathname);
      const isOwnProfilePath =
        pathname === '/profile' ||
        (currentIdent !== null &&
          currentUser !== null &&
          (currentIdent === currentUser.id ||
            currentIdent.toLowerCase() === currentUser.username?.toLowerCase()));
      let currentPathDecoded = pathname;
      try {
        currentPathDecoded = decodeURIComponent(pathname);
      } catch {
        // Keep raw pathname
      }
      if (isOwnProfilePath && currentPathDecoded !== `/@${updatedUser.username}`) {
        router.replace(`/@${encodeURIComponent(updatedUser.username)}`);
      }
    }
  };

  const handleUpdateBio = async (bio: string) => {
    if (!currentUser) return;
    applyUpdatedUser({ ...currentUser, bio, rawBio: bio });
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio }),
      });
      if (res.ok) {
        const data = (await res.json()) as { user?: User };
        if (data.user) {
          applyUpdatedUser(data.user);
        }
      }
    } catch {
      // Keep optimistic state on transient error
    }
  };

  if (!authChecked) {
    return <FesnukLoadingSkeleton />;
  }

  if (!currentUser) {
    return (
      <AuthPage
        onLogin={handleLogin}
        onSignUp={handleSignUp}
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
    findUserByIdentifier(profileIdentifier, state.users, currentUser) ||
    currentUser;

  const shortcuts: ShortcutItem[] = [];

  return (
    <div className="min-h-screen bg-[#e9ebee] text-[#1d2129] font-sans pb-12">
      <TopNavbar
        currentUser={currentUser}
        users={state.users}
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
        onLogout={handleLogout}
        onSetupServer={handleSetupServer}
      />

      {/* Mobile Quick Navigation Bar */}
      <div className="md:hidden bg-white border-b border-slate-200/80 px-3 py-2 sticky top-[44px] z-20 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 min-w-max">
          {(
            [
              ['feed', 'News Feed'],
              ['profile', 'Profile'],
              ['friends', 'Friends'],
              ['messenger', 'Messenger'],
              ['watch', 'Watch'],
              ['marketplace', 'Marketplace'],
              ['groups', 'Groups'],
              ['events', 'Events'],
              ['pages', 'Pages'],
              ['saved', 'Saved'],
              ['memories', 'Memories'],
            ] as const
          ).map(([v, label]) => {
            const isActive =
              activeView === v && !(v === 'feed' && activeGroupFilter);
            return (
              <button
                key={v}
                type="button"
                onClick={() =>
                  v === 'profile'
                    ? handleSelectView('profile', currentUser.id)
                    : handleSelectView(v, undefined, v === 'feed' ? null : undefined)
                }
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#1877f2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Facebook Shell */}
      <main className="max-w-[1160px] mx-auto px-3 sm:px-4 pt-4 flex items-start justify-center gap-4 lg:gap-5">
        <LeftSidebar
          currentUser={currentUser}
          shortcuts={shortcuts}
          activeView={activeView}
          activeGroupFilter={activeGroupFilter}
          pendingRequestsCount={
            friendsOverview?.incomingRequests.length ?? state.friendRequests.length
          }
          onSelectView={handleSelectView}
        />

        {/* Center Column */}
        <section className="flex-1 min-w-0 max-w-[640px]">
          <div key={activeView} className="animate-view-enter space-y-3.5">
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
              friendsOverview={friendsOverview}
              friendActionBusyId={friendActionBusyId}
              onAddFriend={handleAddFriend}
              onConfirmFriend={handleConfirmFriend}
              onRemoveFriend={handleRemoveFriend}
              onOpenFriendsHub={() => handleSelectView('friends')}
              onUpdateBio={handleUpdateBio}
              onUserUpdated={applyUpdatedUser}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenChat={handleOpenChat}
              onOpenCreatePost={() => setIsCreatePostOpen(true)}
            />
          )}

          {activeView === 'friends' && (
            <FriendsView
              friendsData={
                friendsOverview ?? {
                  allUsers: state.users,
                  friends: [],
                  incomingRequests: [],
                  sentRequests: [],
                  suggestions: state.users
                    .filter((u) => u.id !== currentUser.id)
                    .map((u) => ({ user: u, mutualCount: 0, mutualUsers: [] })),
                }
              }
              busyUserId={friendActionBusyId}
              onAddFriend={handleAddFriend}
              onConfirmRequest={handleConfirmFriend}
              onRemoveConnection={handleRemoveFriend}
              onViewProfile={(uid) => handleSelectView('profile', uid)}
              onOpenChat={handleOpenChat}
            />
          )}

          {activeView !== 'feed' && (
            <CreatePostCard
              currentUser={currentUser}
              friends={friends}
              isModalOpen={isCreatePostOpen}
              hideInlineCard
              onOpenModal={() => setIsCreatePostOpen(true)}
              onCloseModal={() => setIsCreatePostOpen(false)}
              onCreatePost={handleCreatePost}
            />
          )}

          {activeView === 'pages' && (
            <PagesView
              currentUser={currentUser}
              allPosts={state.posts}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenChat={handleOpenChat}
              onPostCreated={(created) =>
                setState((prev) => ({
                  ...prev,
                  posts: [
                    created,
                    ...prev.posts.filter((p) => p.id !== created.id),
                  ],
                }))
              }
            />
          )}

          {activeView === 'groups' && (
            <GroupsView
              currentUser={currentUser}
              allPosts={state.posts}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenChat={handleOpenChat}
              onPostCreated={(created) =>
                setState((prev) => ({
                  ...prev,
                  posts: [
                    created,
                    ...prev.posts.filter((p) => p.id !== created.id),
                  ],
                }))
              }
            />
          )}

          {activeView === 'marketplace' && (
            <MarketplaceView
              currentUser={currentUser}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenChatWithInquiry={(sellerId, text) => {
                handleOpenChat(sellerId);
                void handleSendMessage(sellerId, text);
              }}
            />
          )}

          {activeView !== 'feed' &&
            activeView !== 'profile' &&
            activeView !== 'friends' &&
            activeView !== 'pages' &&
            activeView !== 'groups' &&
            activeView !== 'marketplace' && (
            <SecondaryViews
              view={activeView}
              currentUser={currentUser}
              friends={friends}
              allUsers={state.users}
              friendsOverview={friendsOverview}
              pusherConnected={pusherConnected}
              posts={state.posts}
              threads={state.chatThreads}
              onSendMessage={handleSendMessage}
              onAcceptChatRequest={handleAcceptChatRequest}
              onDeclineChatRequest={handleDeclineChatRequest}
              onMarkThreadRead={handleMarkThreadRead}
              onAddFriend={handleAddFriend}
              onReact={handleReact}
              onComment={handleComment}
              onToggleCommentLike={handleToggleCommentLike}
              onShare={handleShare}
              onToggleSave={handleToggleSave}
              onDeletePost={handleDeletePost}
              onAuthorClick={(uid) => handleSelectView('profile', uid)}
              onOpenStream={(stream) => setActiveStreamModal(stream)}
            />
          )}
          </div>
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
        threads={state.chatThreads}
        openChatIds={openChatIds}
        pusherConnected={pusherConnected}
        onOpenChat={handleOpenChat}
        onCloseChat={handleCloseChat}
        onSendMessage={handleSendMessage}
        onAcceptChatRequest={handleAcceptChatRequest}
        onDeclineChatRequest={handleDeclineChatRequest}
      />

      {/* Real-time Pusher Notification Toast */}
      {liveBanner && (
        <div
          style={{ position: 'fixed', bottom: 48, left: 16, zIndex: 70 }}
          className="bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 px-3.5 py-2.5 max-w-[310px] flex items-center gap-2.5 animate-modal-enter"
        >
          {liveBanner.avatar && (
            <img
              src={liveBanner.avatar}
              alt={liveBanner.title}
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/20"
            />
          )}
          <div className="min-w-0">
            <div className="text-[12px] font-bold truncate">
              {liveBanner.title}
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              {liveBanner.body}
            </div>
          </div>
        </div>
      )}

      {/* Live Gaming Stream Modal */}
      {activeStreamModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-backdrop-enter">
          <div className="w-full max-w-[560px] bg-[#18191a] text-white rounded-xl border border-[#3e4042] shadow-2xl overflow-hidden animate-modal-enter">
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

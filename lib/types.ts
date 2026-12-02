export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';

export type AudienceType = 'Public' | 'Friends' | 'Only Me';

export type ActiveView =
  | 'feed'
  | 'profile'
  | 'watch'
  | 'messenger'
  | 'groups'
  | 'pages'
  | 'saved'
  | 'events'
  | 'memories';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password?: string;
  avatar: string;
  coverPhoto: string;
  bio: string;
  work: string;
  education: string;
  location: string;
  hometown: string;
  birthday: string;
  gender: 'Male' | 'Female';
  isOnline?: boolean;
  friendsCount: number;
}

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  createdAtLabel: string;
  likes: number;
  likedByMe?: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  groupName?: string;
  groupBangla?: string;
  feeling?: string;
  taggedFriends?: string[];
  audience: AudienceType;
  createdAtLabel: string;
  text: string;
  image?: string;
  sharedFrom?: {
    authorName: string;
    text: string;
    image?: string;
  };
  reactions: Record<ReactionType, number>;
  myReaction: ReactionType | null;
  comments: CommentItem[];
  shares: number;
  isSaved?: boolean;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  coverImage: string;
  caption?: string;
  bgGradient?: string;
  createdAtLabel: string;
  viewed?: boolean;
}

export interface FriendRequest {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  mutualFriends: number;
  timeAgo: string;
}

export interface NotificationItem {
  id: string;
  actorName: string;
  actorAvatar: string;
  text: string;
  timeAgo: string;
  unread: boolean;
  type: 'like' | 'comment' | 'birthday' | 'group' | 'friend';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timeLabel: string;
}

export interface ChatThread {
  userId: string;
  unread: number;
  messages: ChatMessage[];
}

export interface ShortcutItem {
  id: string;
  name: string;
  badge?: string;
  color: string;
  iconText: string;
  category: 'band' | 'sports' | 'group' | 'gaming';
}

export interface GameStream {
  id: string;
  streamerName: string;
  streamerAvatar: string;
  gameTitle: string;
  viewers: string;
  thumbnail: string;
  accentColor: string;
}

export interface PopularGame {
  id: string;
  title: string;
  subtitle: string;
  viewers: string;
  cover: string;
}

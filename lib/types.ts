export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';

export type AudienceType = 'Public' | 'Friends' | 'Only Me';

export type ActiveView =
  | 'feed'
  | 'profile'
  | 'friends'
  | 'watch'
  | 'messenger'
  | 'groups'
  | 'pages'
  | 'marketplace'
  | 'saved'
  | 'events'
  | 'memories';

export interface FriendConnectionItem {
  friendshipId: string;
  user: User;
  mutualCount: number;
  mutualUsers: User[];
  createdAtLabel: string;
}

export interface FriendSuggestionItem {
  user: User;
  mutualCount: number;
  mutualUsers: User[];
}

export interface FriendsOverviewPayload {
  allUsers: User[];
  friends: FriendConnectionItem[];
  incomingRequests: FriendConnectionItem[];
  sentRequests: FriendConnectionItem[];
  suggestions: FriendSuggestionItem[];
}

export type RelationshipStatusValue =
  | 'single'
  | 'in_a_relationship'
  | 'engaged'
  | 'married'
  | 'complicated'
  | 'separated'
  | 'divorced'
  | 'widowed';

export interface User {
  id: string;
  username?: string;
  phone?: string;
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
  birthDateIso?: string;
  website?: string | null;
  workplace?: string | null;
  jobTitle?: string | null;
  relationshipStatus?: RelationshipStatusValue | null;
  rawBio?: string | null;
  rawEducation?: string | null;
  rawLocation?: string | null;
  rawHometown?: string | null;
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
  groupId?: string;
  groupName?: string;
  pageId?: string;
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
  actorId?: string;
  actorName: string;
  actorAvatar: string;
  text: string;
  timeAgo: string;
  unread: boolean;
  type:
    | 'like'
    | 'comment'
    | 'birthday'
    | 'group'
    | 'friend'
    | 'friend_request'
    | 'friend_accept'
    | 'message'
    | 'message_request';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timeLabel: string;
}

export interface ChatThread {
  conversationId?: string;
  userId: string;
  peer?: User;
  status?: 'active' | 'request';
  initiatorId?: string;
  isFriend?: boolean;
  unread: number;
  messages: ChatMessage[];
}

export interface PusherClientConfig {
  id: number;
  key: string;
  cluster: string;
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

export interface FanPageItem {
  id: string;
  name: string;
  username: string;
  category: string;
  description: string;
  avatar: string;
  coverImage: string;
  website?: string;
  location?: string;
  phone?: string;
  email?: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar: string;
  ownerUsername?: string;
  verified?: boolean;
  followersCount: number;
  likesCount: number;
  isLiked: boolean;
  isFollowing: boolean;
  isOwner: boolean;
  serverName?: string;
  createdAtLabel: string;
}

export interface GroupMemberSummary {
  userId: string;
  name: string;
  avatar: string;
  username?: string;
  role: 'admin' | 'member';
}

export interface GroupItem {
  id: string;
  name: string;
  privacy: 'Public' | 'Private';
  category: string;
  description: string;
  location?: string;
  coverImage: string;
  rules: string[];
  ownerId: string;
  ownerName: string;
  ownerAvatar: string;
  ownerUsername?: string;
  membersCount: number;
  postsPerDay: number;
  isMember: boolean;
  isAdmin: boolean;
  membersPreview: GroupMemberSummary[];
  serverName?: string;
  createdAtLabel: string;
}

export type MarketplaceCondition =
  | 'Baru'
  | 'Bekas - Seperti Baru'
  | 'Bekas - Baik'
  | 'Bekas - Cukup Baik';

export interface MarketplaceItem {
  id: string;
  title: string;
  price: number;
  category: string;
  condition: MarketplaceCondition;
  location: string;
  description: string;
  images: string[];
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  sellerUsername?: string;
  status: 'available' | 'sold';
  savesCount: number;
  isSaved: boolean;
  isSeller: boolean;
  serverName?: string;
  createdAtLabel: string;
}

import crypto from 'node:crypto';
import type { Collection, Document, Filter } from 'mongodb';
import type {
  FanPageItem,
  GroupItem,
  GroupMemberSummary,
  MarketplaceCondition,
  MarketplaceItem,
} from './types';
import {
  advanceRotationIndex,
  formatRelativeTime,
  getCollectionForServer,
  getConfiguredMongoServers,
  takeRotationIndex,
  type MongoServerRow,
} from './mongodb-rotator';

export interface MongoFanPageDoc {
  pageId: string;
  serverId: number;
  serverName: string;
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
  likedBy: string[];
  followerIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoGroupMemberDoc {
  userId: string;
  name: string;
  avatar: string;
  username?: string;
  role: 'admin' | 'member';
  joinedAt: Date;
}

export interface MongoGroupDoc {
  groupId: string;
  serverId: number;
  serverName: string;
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
  members: MongoGroupMemberDoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoMarketplaceDoc {
  listingId: string;
  serverId: number;
  serverName: string;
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
  savedBy: string[];
  createdAt: Date;
  updatedAt: Date;
}

export const FAN_PAGES_COLLECTION = 'fan_pages';
export const GROUPS_COLLECTION = 'groups';
export const MARKETPLACE_COLLECTION = 'marketplace_listings';

export const PAGE_COVER_PRESETS = [
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
];

export const GROUP_COVER_PRESETS = [
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
];

export const MARKETPLACE_IMAGE_PRESETS = [
  'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
];

export function makeDefaultAvatarDataUrl(label: string, colorHex = '#1877f2'): string {
  const initial = (label.trim().charAt(0) || 'F').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="100" fill="${colorHex}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="88" font-weight="700">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function insertWithRotation<T extends object>(
  scope: string,
  collectionName: string,
  buildDoc: (server: MongoServerRow) => T
): Promise<T> {
  const servers = await getConfiguredMongoServers();
  const startIndex = takeRotationIndex(scope, servers.length);
  let lastError: unknown;

  for (let offset = 0; offset < servers.length; offset += 1) {
    const idx = (startIndex + offset) % servers.length;
    const server = servers[idx];
    const doc = buildDoc(server);
    try {
      const col = await getCollectionForServer<T & Document>(
        server,
        collectionName
      );
      await col.insertOne(doc as never);
      advanceRotationIndex(scope, idx, servers.length);
      return doc;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Gagal menyimpan data ${collectionName} ke MongoDB.`);
}

async function listAcrossServers<T extends object>(
  collectionName: string,
  sortBy?: (a: T, b: T) => number
): Promise<T[]> {
  const servers = await getConfiguredMongoServers();
  const results = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<T & Document>(
        server,
        collectionName
      );
      return col.find({}).toArray();
    })
  );

  const items: T[] = [];
  for (const res of results) {
    if (res.status === 'fulfilled') {
      items.push(...(res.value as T[]));
    }
  }

  if (sortBy) {
    items.sort(sortBy);
  }
  return items;
}

async function findInServers<T extends object>(
  collectionName: string,
  filter: Filter<T & Document>
): Promise<{
  server: MongoServerRow;
  collection: Collection<T & Document>;
  doc: T;
} | null> {
  const servers = await getConfiguredMongoServers();

  for (const server of servers) {
    try {
      const collection = await getCollectionForServer<T & Document>(
        server,
        collectionName
      );
      const doc = await collection.findOne(filter);
      if (doc) {
        return { server, collection, doc: doc as T };
      }
    } catch {
      // Continue checking remaining servers.
    }
  }

  return null;
}

function slugifyHandle(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '')
    .slice(0, 24);
  return base || `page${Date.now().toString().slice(-5)}`;
}

// ---------- FAN PAGES ----------

export async function insertFanPageWithRotation(
  payload: Omit<MongoFanPageDoc, 'pageId' | 'serverId' | 'serverName' | 'createdAt' | 'updatedAt'> & {
    pageId?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }
): Promise<MongoFanPageDoc> {
  const now = new Date();
  const pageId = payload.pageId || `page-${crypto.randomUUID()}`;
  const cleanHandle = payload.username.trim() || slugifyHandle(payload.name);

  return insertWithRotation<MongoFanPageDoc>(
    'fan_pages',
    FAN_PAGES_COLLECTION,
    (server) => ({
      ...payload,
      pageId,
      username: cleanHandle,
      serverId: server.id,
      serverName: server.name,
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now,
    })
  );
}

export async function listAllFanPages(): Promise<MongoFanPageDoc[]> {
  return listAcrossServers<MongoFanPageDoc>(
    FAN_PAGES_COLLECTION,
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findFanPageCollection(pageId: string) {
  return findInServers<MongoFanPageDoc>(FAN_PAGES_COLLECTION, { pageId });
}

export function mapMongoFanPageToItem(
  doc: MongoFanPageDoc,
  viewerUserId: string
): FanPageItem {
  const likedBy = Array.isArray(doc.likedBy) ? doc.likedBy : [];
  const followerIds = Array.isArray(doc.followerIds) ? doc.followerIds : [];
  return {
    id: doc.pageId,
    name: doc.name,
    username: doc.username,
    category: doc.category,
    description: doc.description || '',
    avatar: doc.avatar || makeDefaultAvatarDataUrl(doc.name),
    coverImage: doc.coverImage || PAGE_COVER_PRESETS[0],
    website: doc.website,
    location: doc.location,
    phone: doc.phone,
    email: doc.email,
    ownerId: doc.ownerId,
    ownerName: doc.ownerName,
    ownerAvatar: doc.ownerAvatar,
    ownerUsername: doc.ownerUsername,
    verified: Boolean(doc.verified),
    followersCount: followerIds.length,
    likesCount: likedBy.length,
    isLiked: likedBy.includes(viewerUserId),
    isFollowing: followerIds.includes(viewerUserId),
    isOwner: doc.ownerId === viewerUserId,
    serverName: doc.serverName,
    createdAtLabel: formatRelativeTime(doc.createdAt),
  };
}

// ---------- GROUPS ----------

export async function insertGroupWithRotation(
  payload: Omit<MongoGroupDoc, 'groupId' | 'serverId' | 'serverName' | 'createdAt' | 'updatedAt'> & {
    groupId?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }
): Promise<MongoGroupDoc> {
  const now = new Date();
  const groupId = payload.groupId || `grp-${crypto.randomUUID()}`;

  return insertWithRotation<MongoGroupDoc>('groups', GROUPS_COLLECTION, (server) => ({
    ...payload,
    groupId,
    serverId: server.id,
    serverName: server.name,
    createdAt: payload.createdAt || now,
    updatedAt: payload.updatedAt || now,
  }));
}

export async function listAllGroups(): Promise<MongoGroupDoc[]> {
  return listAcrossServers<MongoGroupDoc>(
    GROUPS_COLLECTION,
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findGroupCollection(groupId: string) {
  return findInServers<MongoGroupDoc>(GROUPS_COLLECTION, { groupId });
}

export function mapMongoGroupToItem(
  doc: MongoGroupDoc,
  viewerUserId: string,
  postsCountMap?: Map<string, number>
): GroupItem {
  const members = Array.isArray(doc.members) ? doc.members : [];
  const memberMatch = members.find((m) => m.userId === viewerUserId);
  const membersPreview: GroupMemberSummary[] = members.slice(0, 8).map((m) => ({
    userId: m.userId,
    name: m.name,
    avatar: m.avatar,
    username: m.username,
    role: m.role,
  }));

  return {
    id: doc.groupId,
    name: doc.name,
    privacy: doc.privacy === 'Private' ? 'Private' : 'Public',
    category: doc.category,
    description: doc.description || '',
    location: doc.location,
    coverImage: doc.coverImage || GROUP_COVER_PRESETS[0],
    rules: Array.isArray(doc.rules) ? doc.rules : [],
    ownerId: doc.ownerId,
    ownerName: doc.ownerName,
    ownerAvatar: doc.ownerAvatar,
    ownerUsername: doc.ownerUsername,
    membersCount: members.length,
    postsPerDay: postsCountMap?.get(doc.groupId) ?? 0,
    isMember: Boolean(memberMatch),
    isAdmin: doc.ownerId === viewerUserId || memberMatch?.role === 'admin',
    membersPreview,
    serverName: doc.serverName,
    createdAtLabel: formatRelativeTime(doc.createdAt),
  };
}

// ---------- MARKETPLACE ----------

export async function insertMarketplaceWithRotation(
  payload: Omit<
    MongoMarketplaceDoc,
    'listingId' | 'serverId' | 'serverName' | 'createdAt' | 'updatedAt'
  > & {
    listingId?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }
): Promise<MongoMarketplaceDoc> {
  const now = new Date();
  const listingId = payload.listingId || `mkt-${crypto.randomUUID()}`;

  return insertWithRotation<MongoMarketplaceDoc>(
    'marketplace',
    MARKETPLACE_COLLECTION,
    (server) => ({
      ...payload,
      listingId,
      serverId: server.id,
      serverName: server.name,
      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now,
    })
  );
}

export async function listAllMarketplaceListings(): Promise<MongoMarketplaceDoc[]> {
  return listAcrossServers<MongoMarketplaceDoc>(
    MARKETPLACE_COLLECTION,
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findMarketplaceCollection(listingId: string) {
  return findInServers<MongoMarketplaceDoc>(MARKETPLACE_COLLECTION, { listingId });
}

export function mapMongoMarketplaceToItem(
  doc: MongoMarketplaceDoc,
  viewerUserId: string
): MarketplaceItem {
  const savedBy = Array.isArray(doc.savedBy) ? doc.savedBy : [];
  const images =
    Array.isArray(doc.images) && doc.images.length > 0
      ? doc.images
      : [MARKETPLACE_IMAGE_PRESETS[0]];

  return {
    id: doc.listingId,
    title: doc.title,
    price: Number.isFinite(doc.price) ? Number(doc.price) : 0,
    category: doc.category,
    condition: doc.condition || 'Bekas - Baik',
    location: doc.location || 'Indonesia',
    description: doc.description || '',
    images,
    sellerId: doc.sellerId,
    sellerName: doc.sellerName,
    sellerAvatar: doc.sellerAvatar,
    sellerUsername: doc.sellerUsername,
    status: doc.status === 'sold' ? 'sold' : 'available',
    savesCount: savedBy.length,
    isSaved: savedBy.includes(viewerUserId),
    isSeller: doc.sellerId === viewerUserId,
    serverName: doc.serverName,
    createdAtLabel: formatRelativeTime(doc.createdAt),
  };
}

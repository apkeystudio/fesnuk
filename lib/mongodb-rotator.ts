import { MongoClient, type Collection, type Document } from 'mongodb';
import type { AudienceType, CommentItem, Post, ReactionType } from './types';
import { prisma } from './prisma';

export interface MongoCommentDoc {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  createdAt: Date;
  likedBy: string[];
}

export interface MongoPostDoc {
  postId: string;
  serverId: number;
  serverName: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  groupId?: string;
  groupName?: string;
  pageId?: string;
  feeling?: string;
  taggedFriends?: string[];
  audience: AudienceType;
  text: string;
  image?: string;
  sharedFrom?: {
    authorName: string;
    text: string;
    image?: string;
  };
  reactions: Record<ReactionType, number>;
  reactionByUser: Record<string, ReactionType>;
  comments: MongoCommentDoc[];
  shares: number;
  savedBy: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoServerRow {
  id: number;
  name: string;
  url_mongodb: string;
}

const DEFAULT_DB_NAME = 'fesnuk';
const POSTS_COLLECTION = 'posts';

const globalForMongo = globalThis as unknown as {
  mongoClientPromises?: Map<string, Promise<MongoClient>>;
  mongoRotationIndex?: number;
  mongoRotationScopes?: Map<string, number>;
};

export function takeRotationIndex(scope: string, total: number): number {
  if (!globalForMongo.mongoRotationScopes) {
    globalForMongo.mongoRotationScopes = new Map();
  }
  const current = globalForMongo.mongoRotationScopes.get(scope) ?? 0;
  const normalized = ((current % total) + total) % total;
  globalForMongo.mongoRotationScopes.set(scope, (normalized + 1) % total);
  return normalized;
}

export function advanceRotationIndex(scope: string, slot: number, total: number): void {
  if (!globalForMongo.mongoRotationScopes) {
    globalForMongo.mongoRotationScopes = new Map();
  }
  globalForMongo.mongoRotationScopes.set(scope, (slot + 1) % total);
}

function getClientPool(): Map<string, Promise<MongoClient>> {
  if (!globalForMongo.mongoClientPromises) {
    globalForMongo.mongoClientPromises = new Map();
  }
  return globalForMongo.mongoClientPromises;
}

function extractDbName(uri: string): string {
  try {
    const withoutQuery = uri.split('?')[0] || '';
    const afterProto = withoutQuery.replace(/^mongodb(\+srv)?:\/\//i, '');
    const slashIdx = afterProto.indexOf('/');
    if (slashIdx === -1) return DEFAULT_DB_NAME;
    const dbPart = afterProto.slice(slashIdx + 1).trim();
    return dbPart || DEFAULT_DB_NAME;
  } catch {
    return DEFAULT_DB_NAME;
  }
}

export async function getCollectionForServer<T extends Document>(
  server: MongoServerRow,
  collectionName: string
): Promise<Collection<T>> {
  const pool = getClientPool();
  const key = `${server.id}:${server.url_mongodb}`;

  let clientPromise = pool.get(key);
  if (!clientPromise) {
    const client = new MongoClient(server.url_mongodb, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    clientPromise = client.connect().catch((err) => {
      pool.delete(key);
      throw err;
    });
    pool.set(key, clientPromise);
  }

  const connectedClient = await clientPromise;
  const dbName = extractDbName(server.url_mongodb);
  return connectedClient.db(dbName).collection<T>(collectionName);
}

async function getPostsCollection(
  server: MongoServerRow
): Promise<Collection<MongoPostDoc & Document>> {
  return getCollectionForServer<MongoPostDoc & Document>(server, POSTS_COLLECTION);
}

export async function getConfiguredMongoServers(): Promise<MongoServerRow[]> {
  return prisma.mongodbServer.findMany({
    select: { id: true, name: true, url_mongodb: true },
    orderBy: { id: 'asc' },
  });
}

function takeNextStartIndex(total: number): number {
  const current = globalForMongo.mongoRotationIndex ?? 0;
  const normalized = ((current % total) + total) % total;
  globalForMongo.mongoRotationIndex = (normalized + 1) % total;
  return normalized;
}

export function formatRelativeTime(dateInput: Date | string): string {
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return 'Just now';

  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function mapMongoPostToAppPost(
  doc: MongoPostDoc,
  viewerUserId: string
): Post {
  const comments: CommentItem[] = (doc.comments || []).map((c) => {
    const likedBy = Array.isArray(c.likedBy) ? c.likedBy : [];
    return {
      id: c.id,
      authorId: c.authorId,
      authorName: c.authorName,
      authorAvatar: c.authorAvatar,
      text: c.text,
      createdAtLabel: formatRelativeTime(c.createdAt),
      likes: likedBy.length,
      likedByMe: likedBy.includes(viewerUserId),
    };
  });

  const reactions: Record<ReactionType, number> = {
    like: doc.reactions?.like ?? 0,
    love: doc.reactions?.love ?? 0,
    haha: doc.reactions?.haha ?? 0,
    wow: doc.reactions?.wow ?? 0,
    sad: doc.reactions?.sad ?? 0,
    angry: doc.reactions?.angry ?? 0,
  };

  return {
    id: doc.postId,
    authorId: doc.authorId,
    authorName: doc.authorName,
    authorAvatar: doc.authorAvatar,
    groupId: doc.groupId,
    groupName: doc.groupName,
    pageId: doc.pageId,
    feeling: doc.feeling,
    taggedFriends: doc.taggedFriends,
    audience: doc.audience || 'Public',
    createdAtLabel: formatRelativeTime(doc.createdAt),
    text: doc.text || '',
    image: doc.image,
    sharedFrom: doc.sharedFrom,
    reactions,
    myReaction: doc.reactionByUser?.[viewerUserId] ?? null,
    comments,
    shares: doc.shares ?? 0,
    isSaved: Array.isArray(doc.savedBy) && doc.savedBy.includes(viewerUserId),
  };
}

export async function insertPostWithRotation(
  draft: Omit<MongoPostDoc, 'serverId' | 'serverName'>
): Promise<MongoPostDoc> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) {
    throw new Error(
      'Belum ada server MongoDB yang terdaftar. Tambahkan di menu Admin -> MongoDB Server.'
    );
  }

  const startIdx = takeNextStartIndex(servers.length);
  const errors: string[] = [];

  for (let offset = 0; offset < servers.length; offset++) {
    const slot = (startIdx + offset) % servers.length;
    const server = servers[slot];

    try {
      const col = await getPostsCollection(server);
      const doc: MongoPostDoc = {
        ...draft,
        serverId: server.id,
        serverName: server.name,
      };
      await col.insertOne(doc as MongoPostDoc & Document);

      globalForMongo.mongoRotationIndex = (slot + 1) % servers.length;
      return doc;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MongoDB connection error';
      errors.push(`${server.name}: ${msg}`);
    }
  }

  throw new Error(
    `Gagal menyimpan postingan ke semua server MongoDB (${errors.join(' | ')}).`
  );
}

export async function listAllMongoPosts(): Promise<MongoPostDoc[]> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return [];

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getPostsCollection(server);
      return col.find({}).sort({ createdAt: -1 }).limit(100).toArray();
    })
  );

  const byPostId = new Map<string, MongoPostDoc>();
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    for (const doc of res.value) {
      if (doc.postId && !byPostId.has(doc.postId)) {
        byPostId.set(doc.postId, doc);
      }
    }
  }

  return Array.from(byPostId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findMongoPostCollection(postId: string): Promise<{
  collection: Collection<MongoPostDoc & Document>;
  doc: MongoPostDoc;
} | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getPostsCollection(server);
      const doc = await col.findOne({ postId });
      return doc ? { collection: col, doc } : null;
    })
  );

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value) {
      return res.value;
    }
  }

  return null;
}

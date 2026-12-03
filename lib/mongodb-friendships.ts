import crypto from 'node:crypto';
import type { Collection, Document } from 'mongodb';
import {
  advanceRotationIndex,
  formatRelativeTime,
  getCollectionForServer,
  getConfiguredMongoServers,
  takeRotationIndex,
} from './mongodb-rotator';
import type {
  FriendConnectionItem,
  FriendSuggestionItem,
  FriendsOverviewPayload,
  User,
} from './types';

export type FriendshipStatus = 'pending' | 'accepted';

export interface MongoFriendshipDoc {
  friendshipId: string;
  serverId: number;
  serverName: string;
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  createdAt: Date;
  updatedAt: Date;
}

const FRIENDSHIPS_COLLECTION = 'friendships';
const ROTATION_SCOPE = 'friendships';

export async function listAllMongoFriendships(): Promise<MongoFriendshipDoc[]> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return [];

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoFriendshipDoc & Document>(
        server,
        FRIENDSHIPS_COLLECTION
      );
      return col.find({}).sort({ updatedAt: -1 }).toArray();
    })
  );

  // Deduplicate by unordered user pair (newest document wins)
  const byPair = new Map<string, MongoFriendshipDoc>();
  const allDocs: MongoFriendshipDoc[] = [];

  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    allDocs.push(...res.value);
  }

  allDocs.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  for (const doc of allDocs) {
    const pairKey = [doc.requesterId, doc.recipientId].sort().join(':');
    if (!byPair.has(pairKey)) {
      byPair.set(pairKey, doc);
    }
  }

  return Array.from(byPair.values());
}

export async function findFriendshipPairAcrossServers(
  userA: string,
  userB: string
): Promise<{
  collection: Collection<MongoFriendshipDoc & Document>;
  doc: MongoFriendshipDoc;
} | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const query = {
    $or: [
      { requesterId: userA, recipientId: userB },
      { requesterId: userB, recipientId: userA },
    ],
  };

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoFriendshipDoc & Document>(
        server,
        FRIENDSHIPS_COLLECTION
      );
      const doc = await col.findOne(query);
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

export async function findFriendshipByIdAcrossServers(
  friendshipId: string
): Promise<{
  collection: Collection<MongoFriendshipDoc & Document>;
  doc: MongoFriendshipDoc;
} | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoFriendshipDoc & Document>(
        server,
        FRIENDSHIPS_COLLECTION
      );
      const doc = await col.findOne({ friendshipId });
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

export async function insertFriendshipWithRotation(
  requesterId: string,
  recipientId: string,
  status: FriendshipStatus = 'pending'
): Promise<MongoFriendshipDoc> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) {
    throw new Error(
      'Belum ada server MongoDB terdaftar di Admin -> MongoDB Server.'
    );
  }

  const startIdx = takeRotationIndex(ROTATION_SCOPE, servers.length);
  const now = new Date();
  const errors: string[] = [];

  for (let offset = 0; offset < servers.length; offset++) {
    const slot = (startIdx + offset) % servers.length;
    const server = servers[slot];

    try {
      const col = await getCollectionForServer<MongoFriendshipDoc & Document>(
        server,
        FRIENDSHIPS_COLLECTION
      );
      const doc: MongoFriendshipDoc = {
        friendshipId: `fr-${crypto.randomUUID()}`,
        serverId: server.id,
        serverName: server.name,
        requesterId,
        recipientId,
        status,
        createdAt: now,
        updatedAt: now,
      };
      await col.insertOne(doc as MongoFriendshipDoc & Document);
      advanceRotationIndex(ROTATION_SCOPE, slot, servers.length);
      return doc;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MongoDB connection error';
      errors.push(`${server.name}: ${msg}`);
    }
  }

  throw new Error(
    `Gagal menyimpan pertemanan ke semua server MongoDB (${errors.join(' | ')}).`
  );
}

export function computeFriendsGraph(
  currentUserId: string,
  allUsers: User[],
  friendships: MongoFriendshipDoc[]
): FriendsOverviewPayload {
  const usersById = new Map<string, User>();
  for (const u of allUsers) {
    usersById.set(u.id, u);
  }

  // Build adjacency map of accepted friendships across all users
  const acceptedAdj = new Map<string, Set<string>>();
  const ensureSet = (uid: string) => {
    let set = acceptedAdj.get(uid);
    if (!set) {
      set = new Set<string>();
      acceptedAdj.set(uid, set);
    }
    return set;
  };

  for (const fr of friendships) {
    if (fr.status === 'accepted') {
      ensureSet(fr.requesterId).add(fr.recipientId);
      ensureSet(fr.recipientId).add(fr.requesterId);
    }
  }

  const myAcceptedIds = acceptedAdj.get(currentUserId) ?? new Set<string>();

  const getMutualUsers = (otherUserId: string): User[] => {
    const otherAccepted = acceptedAdj.get(otherUserId);
    if (!otherAccepted) return [];
    const mutual: User[] = [];
    for (const id of myAcceptedIds) {
      if (id !== otherUserId && otherAccepted.has(id)) {
        const u = usersById.get(id);
        if (u) mutual.push(u);
      }
    }
    return mutual;
  };

  // Enrich each user's friendsCount from accepted graph
  const enrichedUsers = allUsers.map((u) => {
    const count = acceptedAdj.get(u.id)?.size ?? 0;
    return { ...u, friendsCount: count };
  });
  const enrichedById = new Map(enrichedUsers.map((u) => [u.id, u]));

  const friends: FriendConnectionItem[] = [];
  const incomingRequests: FriendConnectionItem[] = [];
  const sentRequests: FriendConnectionItem[] = [];
  const relatedIds = new Set<string>([currentUserId]);

  for (const fr of friendships) {
    const involvesMe =
      fr.requesterId === currentUserId || fr.recipientId === currentUserId;
    if (!involvesMe) continue;

    const otherId =
      fr.requesterId === currentUserId ? fr.recipientId : fr.requesterId;
    const otherUser = enrichedById.get(otherId);
    if (!otherUser) continue;

    relatedIds.add(otherId);
    const mutualUsers = getMutualUsers(otherId);

    const item: FriendConnectionItem = {
      friendshipId: fr.friendshipId,
      user: otherUser,
      mutualCount: mutualUsers.length,
      mutualUsers,
      createdAtLabel: formatRelativeTime(fr.createdAt),
    };

    if (fr.status === 'accepted') {
      friends.push(item);
    } else if (fr.recipientId === currentUserId) {
      incomingRequests.push(item);
    } else {
      sentRequests.push(item);
    }
  }

  const suggestions: FriendSuggestionItem[] = enrichedUsers
    .filter((u) => !relatedIds.has(u.id))
    .map((u) => {
      const mutualUsers = getMutualUsers(u.id);
      return {
        user: u,
        mutualCount: mutualUsers.length,
        mutualUsers,
      };
    })
    .sort((a, b) => b.mutualCount - a.mutualCount);

  return {
    allUsers: enrichedUsers,
    friends,
    incomingRequests,
    sentRequests,
    suggestions,
  };
}

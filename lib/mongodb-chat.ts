import crypto from 'node:crypto';
import type { Collection, Document } from 'mongodb';
import {
  advanceRotationIndex,
  formatRelativeTime,
  getCollectionForServer,
  getConfiguredMongoServers,
  takeRotationIndex,
} from './mongodb-rotator';
import type { ChatMessage, ChatThread, NotificationItem, User } from './types';

export type ConversationStatus = 'active' | 'request';

export interface MongoChatMessageDoc {
  id: string;
  senderId: string;
  text: string;
  createdAt: Date;
}

export interface MongoConversationDoc {
  conversationId: string;
  serverId: number;
  serverName: string;
  participants: [string, string];
  initiatorId: string;
  status: ConversationStatus;
  unreadBy: Record<string, number>;
  messages: MongoChatMessageDoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MongoNotificationDoc {
  notificationId: string;
  serverId: number;
  serverName: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  text: string;
  type: NotificationItem['type'];
  unread: boolean;
  createdAt: Date;
}

const CONVERSATIONS_COLLECTION = 'conversations';
const NOTIFICATIONS_COLLECTION = 'notifications';

function formatMessageTime(dateInput: Date | string): string {
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return 'Now';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function mapConversationToChatThread(
  doc: MongoConversationDoc,
  viewerUserId: string,
  usersById: Map<string, User>,
  friendIds: Set<string>
): ChatThread | null {
  const peerId = doc.participants.find((id) => id !== viewerUserId);
  if (!peerId) return null;

  const peer = usersById.get(peerId);
  const messages: ChatMessage[] = (doc.messages || []).map((m) => ({
    id: m.id,
    senderId: m.senderId,
    text: m.text,
    timeLabel: formatMessageTime(m.createdAt),
  }));

  return {
    conversationId: doc.conversationId,
    userId: peerId,
    peer,
    status: doc.status,
    initiatorId: doc.initiatorId,
    isFriend: friendIds.has(peerId),
    unread: doc.unreadBy?.[viewerUserId] ?? 0,
    messages,
  };
}

export async function listConversationsForUser(
  userId: string
): Promise<MongoConversationDoc[]> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return [];

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoConversationDoc & Document>(
        server,
        CONVERSATIONS_COLLECTION
      );
      return col
        .find({ participants: userId })
        .sort({ updatedAt: -1 })
        .toArray();
    })
  );

  const byPair = new Map<string, MongoConversationDoc>();
  const allDocs: MongoConversationDoc[] = [];

  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    allDocs.push(...res.value);
  }

  allDocs.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  for (const doc of allDocs) {
    const pairKey = [...doc.participants].sort().join(':');
    if (!byPair.has(pairKey)) {
      byPair.set(pairKey, doc);
    }
  }

  return Array.from(byPair.values());
}

export async function findConversationPairAcrossServers(
  userA: string,
  userB: string
): Promise<{
  collection: Collection<MongoConversationDoc & Document>;
  doc: MongoConversationDoc;
} | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const sortedPair = [userA, userB].sort() as [string, string];
  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoConversationDoc & Document>(
        server,
        CONVERSATIONS_COLLECTION
      );
      const doc = await col.findOne({ participants: sortedPair });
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

export async function findConversationByIdAcrossServers(
  conversationId: string
): Promise<{
  collection: Collection<MongoConversationDoc & Document>;
  doc: MongoConversationDoc;
} | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoConversationDoc & Document>(
        server,
        CONVERSATIONS_COLLECTION
      );
      const doc = await col.findOne({ conversationId });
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

export async function sendRotatedChatMessage(input: {
  senderId: string;
  recipientId: string;
  text: string;
  isFriend: boolean;
}): Promise<{
  conversation: MongoConversationDoc;
  message: MongoChatMessageDoc;
  createdNewConversation: boolean;
}> {
  const now = new Date();
  const newMsg: MongoChatMessageDoc = {
    id: `m-${crypto.randomUUID()}`,
    senderId: input.senderId,
    text: input.text,
    createdAt: now,
  };

  const existing = await findConversationPairAcrossServers(
    input.senderId,
    input.recipientId
  );

  if (existing) {
    const { collection, doc } = existing;
    const recipientReplied =
      doc.status === 'request' && doc.initiatorId !== input.senderId;
    const nextStatus: ConversationStatus =
      input.isFriend || recipientReplied ? 'active' : doc.status;

    const nextMessages = [...(doc.messages || []), newMsg];
    const nextUnreadBy = {
      ...(doc.unreadBy || {}),
      [input.senderId]: 0,
      [input.recipientId]: (doc.unreadBy?.[input.recipientId] ?? 0) + 1,
    };

    await collection.updateOne(
      { conversationId: doc.conversationId },
      {
        $set: {
          status: nextStatus,
          messages: nextMessages,
          unreadBy: nextUnreadBy,
          updatedAt: now,
        },
      }
    );

    return {
      conversation: {
        ...doc,
        status: nextStatus,
        messages: nextMessages,
        unreadBy: nextUnreadBy,
        updatedAt: now,
      },
      message: newMsg,
      createdNewConversation: false,
    };
  }

  // New conversation: store onto rotated MongoDB server!
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) {
    throw new Error(
      'Belum ada server MongoDB terdaftar di Admin -> MongoDB Server.'
    );
  }

  const startIdx = takeRotationIndex(CONVERSATIONS_COLLECTION, servers.length);
  const sortedParticipants = [input.senderId, input.recipientId].sort() as [
    string,
    string,
  ];
  const initialStatus: ConversationStatus = input.isFriend ? 'active' : 'request';
  const errors: string[] = [];

  for (let offset = 0; offset < servers.length; offset++) {
    const slot = (startIdx + offset) % servers.length;
    const server = servers[slot];

    try {
      const col = await getCollectionForServer<MongoConversationDoc & Document>(
        server,
        CONVERSATIONS_COLLECTION
      );
      const newDoc: MongoConversationDoc = {
        conversationId: `conv-${crypto.randomUUID()}`,
        serverId: server.id,
        serverName: server.name,
        participants: sortedParticipants,
        initiatorId: input.senderId,
        status: initialStatus,
        unreadBy: {
          [input.senderId]: 0,
          [input.recipientId]: 1,
        },
        messages: [newMsg],
        createdAt: now,
        updatedAt: now,
      };
      await col.insertOne(newDoc as MongoConversationDoc & Document);
      advanceRotationIndex(CONVERSATIONS_COLLECTION, slot, servers.length);
      return {
        conversation: newDoc,
        message: newMsg,
        createdNewConversation: true,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MongoDB connection error';
      errors.push(`${server.name}: ${msg}`);
    }
  }

  throw new Error(
    `Gagal menyimpan pesan ke server MongoDB (${errors.join(' | ')}).`
  );
}

export async function insertNotificationWithRotation(input: {
  recipientId: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  text: string;
  type: NotificationItem['type'];
}): Promise<NotificationItem | null> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return null;

  const startIdx = takeRotationIndex(NOTIFICATIONS_COLLECTION, servers.length);
  const now = new Date();

  for (let offset = 0; offset < servers.length; offset++) {
    const slot = (startIdx + offset) % servers.length;
    const server = servers[slot];
    try {
      const col = await getCollectionForServer<MongoNotificationDoc & Document>(
        server,
        NOTIFICATIONS_COLLECTION
      );
      const doc: MongoNotificationDoc = {
        notificationId: `notif-${crypto.randomUUID()}`,
        serverId: server.id,
        serverName: server.name,
        recipientId: input.recipientId,
        actorId: input.actorId,
        actorName: input.actorName,
        actorAvatar: input.actorAvatar,
        text: input.text,
        type: input.type,
        unread: true,
        createdAt: now,
      };
      await col.insertOne(doc as MongoNotificationDoc & Document);
      advanceRotationIndex(NOTIFICATIONS_COLLECTION, slot, servers.length);

      return {
        id: doc.notificationId,
        actorId: doc.actorId,
        actorName: doc.actorName,
        actorAvatar: doc.actorAvatar,
        text: doc.text,
        timeAgo: 'Just now',
        unread: true,
        type: doc.type,
      };
    } catch {
      // Try next MongoDB server
    }
  }

  return null;
}

export async function listNotificationsForUser(
  recipientId: string
): Promise<NotificationItem[]> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return [];

  const settled = await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoNotificationDoc & Document>(
        server,
        NOTIFICATIONS_COLLECTION
      );
      return col
        .find({ recipientId })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray();
    })
  );

  const byId = new Map<string, MongoNotificationDoc>();
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    for (const doc of res.value) {
      if (!byId.has(doc.notificationId)) {
        byId.set(doc.notificationId, doc);
      }
    }
  }

  return Array.from(byId.values())
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 30)
    .map((n) => ({
      id: n.notificationId,
      actorId: n.actorId,
      actorName: n.actorName,
      actorAvatar: n.actorAvatar,
      text: n.text,
      timeAgo: formatRelativeTime(n.createdAt),
      unread: n.unread,
      type: n.type,
    }));
}

export async function markAllNotificationsRead(recipientId: string): Promise<void> {
  const servers = await getConfiguredMongoServers();
  if (servers.length === 0) return;

  await Promise.allSettled(
    servers.map(async (server) => {
      const col = await getCollectionForServer<MongoNotificationDoc & Document>(
        server,
        NOTIFICATIONS_COLLECTION
      );
      await col.updateMany(
        { recipientId, unread: true },
        { $set: { unread: false } }
      );
    })
  );
}

import Pusher from 'pusher';
import { prisma } from './prisma';
import type { PusherClientConfig } from './types';

interface PusherRow {
  id: number;
  name: string;
  app_id: string;
  key: string;
  secret: string;
  cluster: string;
}

const globalForPusher = globalThis as unknown as {
  pusherClients?: Map<string, Pusher>;
  pusherRotationIndex?: number;
};

function getPusherPool(): Map<string, Pusher> {
  if (!globalForPusher.pusherClients) {
    globalForPusher.pusherClients = new Map();
  }
  return globalForPusher.pusherClients;
}

function getPusherInstance(row: PusherRow): Pusher {
  const pool = getPusherPool();
  const cacheKey = `${row.id}:${row.app_id}:${row.key}:${row.cluster}`;
  let client = pool.get(cacheKey);
  if (!client) {
    client = new Pusher({
      appId: row.app_id,
      key: row.key,
      secret: row.secret,
      cluster: row.cluster,
      useTLS: true,
    });
    pool.set(cacheKey, client);
  }
  return client;
}

export function getUserPusherChannel(userId: string): string {
  return `fesnuk-user-${userId}`;
}

export async function getPublicPusherConfigs(): Promise<PusherClientConfig[]> {
  const rows = await prisma.pusherData.findMany({
    select: { id: true, key: true, cluster: true },
    orderBy: { id: 'asc' },
  });
  return rows;
}

export async function triggerPusherEvent(
  channels: string | string[],
  event: string,
  payload: unknown
): Promise<{ delivered: boolean; serverId?: number }> {
  const rows = await prisma.pusherData.findMany({
    orderBy: { id: 'asc' },
  });

  if (rows.length === 0) {
    return { delivered: false };
  }

  const current = globalForPusher.pusherRotationIndex ?? 0;
  const startIdx = ((current % rows.length) + rows.length) % rows.length;
  globalForPusher.pusherRotationIndex = (startIdx + 1) % rows.length;

  for (let offset = 0; offset < rows.length; offset++) {
    const slot = (startIdx + offset) % rows.length;
    const row = rows[slot];
    try {
      const client = getPusherInstance(row);
      await client.trigger(channels, event, payload);
      globalForPusher.pusherRotationIndex = (slot + 1) % rows.length;
      return { delivered: true, serverId: row.id };
    } catch (err) {
      console.error(`Pusher trigger failed on ${row.name}:`, err);
    }
  }

  return { delivered: false };
}

import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  findFriendshipPairAcrossServers,
  listAllMongoFriendships,
} from '@/lib/mongodb-friendships';
import {
  findConversationByIdAcrossServers,
  findConversationPairAcrossServers,
  insertNotificationWithRotation,
  listConversationsForUser,
  mapConversationToChatThread,
  sendRotatedChatMessage,
} from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';
import type { ChatThread, User } from '@/lib/types';

async function loadUsersAndFriendIds(viewerId: string): Promise<{
  usersById: Map<string, User>;
  friendIds: Set<string>;
}> {
  const [dbUsers, friendships] = await Promise.all([
    prisma.user.findMany({
      include: { profile: true },
    }),
    listAllMongoFriendships(),
  ]);

  const usersById = new Map<string, User>();
  for (const u of dbUsers) {
    const mapped = mapDbUserToAppUser(u);
    usersById.set(mapped.id, mapped);
  }

  const friendIds = new Set<string>();
  for (const fr of friendships) {
    if (fr.status !== 'accepted') continue;
    if (fr.requesterId === viewerId) friendIds.add(fr.recipientId);
    if (fr.recipientId === viewerId) friendIds.add(fr.requesterId);
  }

  return { usersById, friendIds };
}

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [{ usersById, friendIds }, convDocs] = await Promise.all([
      loadUsersAndFriendIds(authUser.uuid),
      listConversationsForUser(authUser.uuid),
    ]);

    const threads: ChatThread[] = [];
    for (const doc of convDocs) {
      const mapped = mapConversationToChatThread(
        doc,
        authUser.uuid,
        usersById,
        friendIds
      );
      if (mapped) threads.push(mapped);
    }

    return NextResponse.json(
      { threads },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/chat error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat percakapan.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const peerId = String(body.peerId ?? '').trim();
    const text =
      typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '';

    if (!peerId || peerId === authUser.uuid || !text) {
      return NextResponse.json(
        { error: 'Penerima dan teks pesan wajib diisi.' },
        { status: 400 }
      );
    }

    const peerDb = await prisma.user.findUnique({
      where: { uuid: peerId },
      include: { profile: true },
    });
    if (!peerDb) {
      return NextResponse.json(
        { error: 'Pengguna tujuan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const friendship = await findFriendshipPairAcrossServers(
      authUser.uuid,
      peerId
    );
    const isFriend = friendship?.doc.status === 'accepted';

    const { conversation, message } = await sendRotatedChatMessage({
      senderId: authUser.uuid,
      recipientId: peerId,
      text,
      isFriend,
    });

    const senderApp = mapDbUserToAppUser(authUser);
    const peerApp = mapDbUserToAppUser(peerDb);

    const usersByIdForSender = new Map<string, User>([
      [senderApp.id, senderApp],
      [peerApp.id, peerApp],
    ]);
    const friendSet = new Set<string>(isFriend ? [peerId, authUser.uuid] : []);

    const senderThread = mapConversationToChatThread(
      conversation,
      authUser.uuid,
      usersByIdForSender,
      friendSet
    );
    const recipientThread = mapConversationToChatThread(
      conversation,
      peerId,
      usersByIdForSender,
      friendSet
    );

    const timeLabel = new Date(message.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Real-time Pusher live chat trigger to recipient
    await triggerPusherEvent(getUserPusherChannel(peerId), 'chat:message', {
      conversationId: conversation.conversationId,
      senderId: authUser.uuid,
      sender: senderApp,
      status: conversation.status,
      initiatorId: conversation.initiatorId,
      isFriend,
      message: {
        id: message.id,
        senderId: message.senderId,
        text: message.text,
        timeLabel,
      },
      thread: recipientThread,
    });

    // Also create & push real-time notification via Pusher
    const notif = await insertNotificationWithRotation({
      recipientId: peerId,
      actorId: senderApp.id,
      actorName: senderApp.name,
      actorAvatar: senderApp.avatar,
      text:
        conversation.status === 'request'
          ? `mengirim permintaan pesan: "${text.slice(0, 60)}"`
          : `mengirim pesan baru: "${text.slice(0, 60)}"`,
      type: conversation.status === 'request' ? 'message_request' : 'message',
    });

    if (notif) {
      await triggerPusherEvent(
        getUserPusherChannel(peerId),
        'notification:new',
        notif
      );
    }

    return NextResponse.json(
      {
        thread: senderThread,
        status: conversation.status,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/chat error:', err);
    return NextResponse.json(
      { error: 'Gagal mengirim pesan.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const conversationId = String(body.conversationId ?? '').trim();
    const peerId = String(body.peerId ?? '').trim();
    const action = String(body.action ?? 'read').trim();

    const located = conversationId
      ? await findConversationByIdAcrossServers(conversationId)
      : peerId
        ? await findConversationPairAcrossServers(authUser.uuid, peerId)
        : null;

    if (!located) {
      return NextResponse.json(
        { error: 'Percakapan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = located;
    if (!doc.participants.includes(authUser.uuid)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const nextUnreadBy = {
      ...(doc.unreadBy || {}),
      [authUser.uuid]: 0,
    };
    const nextStatus =
      action === 'accept' && doc.initiatorId !== authUser.uuid
        ? 'active'
        : doc.status;

    const now = new Date();
    await collection.updateOne(
      { conversationId: doc.conversationId },
      {
        $set: {
          status: nextStatus,
          unreadBy: nextUnreadBy,
          updatedAt: now,
        },
      }
    );

    const otherPeerId = doc.participants.find((id) => id !== authUser.uuid);
    if (action === 'accept' && otherPeerId) {
      await triggerPusherEvent(
        getUserPusherChannel(otherPeerId),
        'chat:accepted',
        {
          conversationId: doc.conversationId,
          acceptedBy: authUser.uuid,
        }
      );
    }

    const { usersById, friendIds } = await loadUsersAndFriendIds(authUser.uuid);
    const updatedThread = mapConversationToChatThread(
      { ...doc, status: nextStatus, unreadBy: nextUnreadBy, updatedAt: now },
      authUser.uuid,
      usersById,
      friendIds
    );

    return NextResponse.json({ thread: updatedThread });
  } catch (err) {
    console.error('PATCH /api/chat error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui percakapan.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId')?.trim() || '';
    const peerId = searchParams.get('peerId')?.trim() || '';

    const located = conversationId
      ? await findConversationByIdAcrossServers(conversationId)
      : peerId
        ? await findConversationPairAcrossServers(authUser.uuid, peerId)
        : null;

    if (!located) {
      return NextResponse.json(
        { error: 'Percakapan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = located;
    if (!doc.participants.includes(authUser.uuid)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await collection.deleteOne({ conversationId: doc.conversationId });
    return NextResponse.json({ ok: true, conversationId: doc.conversationId });
  } catch (err) {
    console.error('DELETE /api/chat error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus percakapan.' },
      { status: 500 }
    );
  }
}

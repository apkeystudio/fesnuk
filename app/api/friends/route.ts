import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  computeFriendsGraph,
  findFriendshipByIdAcrossServers,
  findFriendshipPairAcrossServers,
  insertFriendshipWithRotation,
  listAllMongoFriendships,
} from '@/lib/mongodb-friendships';
import { insertNotificationWithRotation } from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';

async function loadAllAppUsers() {
  const dbUsers = await prisma.user.findMany({
    orderBy: { create_at: 'desc' },
    include: { profile: true },
  });
  return dbUsers.map(mapDbUserToAppUser);
}

export async function GET(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [allUsers, friendships] = await Promise.all([
      loadAllAppUsers(),
      listAllMongoFriendships(),
    ]);

    const overview = computeFriendsGraph(authUser.uuid, allUsers, friendships);

    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId')?.trim();

    let profileFriendsData = null;
    if (profileId) {
      const targetGraph = computeFriendsGraph(profileId, allUsers, friendships);
      const myFriendIds = new Set(overview.friends.map((f) => f.user.id));
      const mutualWithProfile = targetGraph.friends.filter((f) =>
        myFriendIds.has(f.user.id)
      );
      profileFriendsData = {
        profileId,
        friends: targetGraph.friends,
        mutualFriends: mutualWithProfile,
      };
    }

    return NextResponse.json(
      {
        ...overview,
        profileFriendsData,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/friends error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat data pertemanan.' },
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
    const targetUserId = String(body.targetUserId ?? '').trim();

    if (!targetUserId || targetUserId === authUser.uuid) {
      return NextResponse.json(
        { error: 'Target user tidak valid.' },
        { status: 400 }
      );
    }

    const targetExists = await prisma.user.findUnique({
      where: { uuid: targetUserId },
      select: { uuid: true },
    });
    if (!targetExists) {
      return NextResponse.json(
        { error: 'Pengguna tidak ditemukan.' },
        { status: 404 }
      );
    }

    const existing = await findFriendshipPairAcrossServers(
      authUser.uuid,
      targetUserId
    );

    if (existing) {
      const { collection, doc } = existing;
      if (doc.status === 'accepted') {
        return NextResponse.json(
          { error: 'Kalian sudah berteman.' },
          { status: 409 }
        );
      }
      // If target already sent us a pending request, accept immediately!
      if (doc.recipientId === authUser.uuid) {
        const now = new Date();
        await collection.updateOne(
          { friendshipId: doc.friendshipId },
          { $set: { status: 'accepted', updatedAt: now } }
        );
        const actor = mapDbUserToAppUser(authUser);
        const notif = await insertNotificationWithRotation({
          recipientId: targetUserId,
          actorId: actor.id,
          actorName: actor.name,
          actorAvatar: actor.avatar,
          text: 'menerima permintaan pertemanan Anda.',
          type: 'friend_accept',
        });
        await triggerPusherEvent(
          getUserPusherChannel(targetUserId),
          'friends:updated',
          { kind: 'accepted', byUserId: actor.id }
        );
        if (notif) {
          await triggerPusherEvent(
            getUserPusherChannel(targetUserId),
            'notification:new',
            notif
          );
        }
      }
    } else {
      await insertFriendshipWithRotation(authUser.uuid, targetUserId, 'pending');
      const actor = mapDbUserToAppUser(authUser);
      const notif = await insertNotificationWithRotation({
        recipientId: targetUserId,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        text: 'mengirim permintaan pertemanan kepada Anda.',
        type: 'friend_request',
      });
      await triggerPusherEvent(
        getUserPusherChannel(targetUserId),
        'friends:updated',
        { kind: 'request', byUserId: actor.id }
      );
      if (notif) {
        await triggerPusherEvent(
          getUserPusherChannel(targetUserId),
          'notification:new',
          notif
        );
      }
    }

    const [allUsers, friendships] = await Promise.all([
      loadAllAppUsers(),
      listAllMongoFriendships(),
    ]);

    return NextResponse.json(
      computeFriendsGraph(authUser.uuid, allUsers, friendships),
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/friends error:', err);
    return NextResponse.json(
      { error: 'Gagal mengirim permintaan pertemanan.' },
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
    const friendshipId = String(body.friendshipId ?? '').trim();
    const targetUserId = String(body.targetUserId ?? '').trim();

    const located = friendshipId
      ? await findFriendshipByIdAcrossServers(friendshipId)
      : targetUserId
        ? await findFriendshipPairAcrossServers(authUser.uuid, targetUserId)
        : null;

    if (!located) {
      return NextResponse.json(
        { error: 'Permintaan pertemanan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = located;
    if (doc.recipientId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Anda tidak berhak mengonfirmasi permintaan ini.' },
        { status: 403 }
      );
    }

    await collection.updateOne(
      { friendshipId: doc.friendshipId },
      { $set: { status: 'accepted', updatedAt: new Date() } }
    );

    const actor = mapDbUserToAppUser(authUser);
    const notif = await insertNotificationWithRotation({
      recipientId: doc.requesterId,
      actorId: actor.id,
      actorName: actor.name,
      actorAvatar: actor.avatar,
      text: 'menerima permintaan pertemanan Anda.',
      type: 'friend_accept',
    });
    await triggerPusherEvent(
      getUserPusherChannel(doc.requesterId),
      'friends:updated',
      { kind: 'accepted', byUserId: actor.id }
    );
    if (notif) {
      await triggerPusherEvent(
        getUserPusherChannel(doc.requesterId),
        'notification:new',
        notif
      );
    }

    const [allUsers, friendships] = await Promise.all([
      loadAllAppUsers(),
      listAllMongoFriendships(),
    ]);

    return NextResponse.json(
      computeFriendsGraph(authUser.uuid, allUsers, friendships)
    );
  } catch (err) {
    console.error('PATCH /api/friends error:', err);
    return NextResponse.json(
      { error: 'Gagal mengonfirmasi permintaan pertemanan.' },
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
    const friendshipId = searchParams.get('friendshipId')?.trim();
    const targetUserId = searchParams.get('targetUserId')?.trim();

    const located = friendshipId
      ? await findFriendshipByIdAcrossServers(friendshipId)
      : targetUserId
        ? await findFriendshipPairAcrossServers(authUser.uuid, targetUserId)
        : null;

    if (!located) {
      return NextResponse.json(
        { error: 'Data pertemanan tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = located;
    if (doc.requesterId !== authUser.uuid && doc.recipientId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Tidak memiliki izin.' },
        { status: 403 }
      );
    }

    await collection.deleteOne({ friendshipId: doc.friendshipId });

    const [allUsers, friendships] = await Promise.all([
      loadAllAppUsers(),
      listAllMongoFriendships(),
    ]);

    return NextResponse.json(
      computeFriendsGraph(authUser.uuid, allUsers, friendships)
    );
  } catch (err) {
    console.error('DELETE /api/friends error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui status pertemanan.' },
      { status: 500 }
    );
  }
}

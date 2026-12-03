import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  findMongoPostCollection,
  insertPostWithRotation,
  mapMongoPostToAppPost,
} from '@/lib/mongodb-rotator';
import { insertNotificationWithRotation } from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';

export async function POST(
  req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]/share'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const body = (await req.json().catch(() => ({}))) as {
      text?: string;
      fallbackOriginal?: {
        authorName?: string;
        text?: string;
        image?: string;
      };
    };

    const located = await findMongoPostCollection(postId);
    let sharedSource: { authorName: string; text: string; image?: string } | null =
      null;
    let originalShares: number | null = null;

    if (located) {
      const { collection, doc } = located;
      const now = new Date();
      await collection.updateOne(
        { postId },
        { $inc: { shares: 1 }, $set: { updatedAt: now } }
      );
      originalShares = (doc.shares ?? 0) + 1;
      sharedSource = doc.sharedFrom
        ? doc.sharedFrom
        : {
            authorName: doc.authorName,
            text: doc.text,
            ...(doc.image ? { image: doc.image } : {}),
          };
    } else if (body.fallbackOriginal?.authorName) {
      sharedSource = {
        authorName: body.fallbackOriginal.authorName,
        text: body.fallbackOriginal.text || '',
        ...(body.fallbackOriginal.image
          ? { image: body.fallbackOriginal.image }
          : {}),
      };
    } else {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    const appAuthor = mapDbUserToAppUser(authUser);
    const now = new Date();
    const createdShare = await insertPostWithRotation({
      postId: `post-share-${crypto.randomUUID()}`,
      authorId: appAuthor.id,
      authorName: appAuthor.name,
      authorAvatar: appAuthor.avatar,
      audience: 'Public',
      text: typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '',
      sharedFrom: sharedSource,
      reactions: { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
      reactionByUser: {},
      comments: [],
      shares: 0,
      savedBy: [],
      createdAt: now,
      updatedAt: now,
    });

    if (located && located.doc.authorId !== authUser.uuid) {
      const notif = await insertNotificationWithRotation({
        recipientId: located.doc.authorId,
        actorId: appAuthor.id,
        actorName: appAuthor.name,
        actorAvatar: appAuthor.avatar,
        text: 'membagikan postingan Anda.',
        type: 'friend',
      });
      if (notif) {
        await triggerPusherEvent(
          getUserPusherChannel(located.doc.authorId),
          'notification:new',
          notif
        );
      }
    }

    return NextResponse.json(
      {
        sharedPost: mapMongoPostToAppPost(createdShare, authUser.uuid),
        originalPostId: postId,
        originalShares,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/posts/[postId]/share error:', err);
    return NextResponse.json(
      { error: 'Gagal membagikan postingan.' },
      { status: 500 }
    );
  }
}

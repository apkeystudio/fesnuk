import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  findMongoPostCollection,
  mapMongoPostToAppPost,
  type MongoCommentDoc,
} from '@/lib/mongodb-rotator';
import { insertNotificationWithRotation } from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';

export async function POST(
  req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]/comments'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const body = (await req.json()) as Record<string, unknown>;
    const text =
      typeof body.text === 'string' ? body.text.trim().slice(0, 1500) : '';

    if (!text) {
      return NextResponse.json(
        { error: 'Komentar tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const located = await findMongoPostCollection(postId);
    if (!located) {
      return NextResponse.json({ notStoredInMongo: true }, { status: 404 });
    }

    const appUser = mapDbUserToAppUser(authUser);
    const now = new Date();
    const newComment: MongoCommentDoc = {
      id: `c-${crypto.randomUUID()}`,
      authorId: appUser.id,
      authorName: appUser.name,
      authorAvatar: appUser.avatar,
      text,
      createdAt: now,
      likedBy: [],
    };

    const { collection, doc } = located;
    const updatedComments = [...(doc.comments || []), newComment];

    await collection.updateOne(
      { postId },
      {
        $set: {
          comments: updatedComments,
          updatedAt: now,
        },
      }
    );

    if (doc.authorId !== authUser.uuid) {
      const notif = await insertNotificationWithRotation({
        recipientId: doc.authorId,
        actorId: appUser.id,
        actorName: appUser.name,
        actorAvatar: appUser.avatar,
        text: `mengomentari postingan Anda: "${text.slice(0, 60)}"`,
        type: 'comment',
      });
      if (notif) {
        await triggerPusherEvent(
          getUserPusherChannel(doc.authorId),
          'notification:new',
          notif
        );
      }
    }

    return NextResponse.json(
      {
        post: mapMongoPostToAppPost(
          { ...doc, comments: updatedComments, updatedAt: now },
          authUser.uuid
        ),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/posts/[postId]/comments error:', err);
    return NextResponse.json(
      { error: 'Gagal menambahkan komentar.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]/comments'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const body = (await req.json()) as Record<string, unknown>;
    const commentId = String(body.commentId ?? '').trim();

    if (!commentId) {
      return NextResponse.json(
        { error: 'Comment ID is required.' },
        { status: 400 }
      );
    }

    const located = await findMongoPostCollection(postId);
    if (!located) {
      return NextResponse.json({ notStoredInMongo: true }, { status: 404 });
    }

    const { collection, doc } = located;
    const updatedComments = (doc.comments || []).map((c) => {
      if (c.id !== commentId) return c;
      const likedBy = Array.isArray(c.likedBy) ? [...c.likedBy] : [];
      const existsIdx = likedBy.indexOf(authUser.uuid);
      if (existsIdx >= 0) {
        likedBy.splice(existsIdx, 1);
      } else {
        likedBy.push(authUser.uuid);
      }
      return { ...c, likedBy };
    });

    const now = new Date();
    await collection.updateOne(
      { postId },
      {
        $set: {
          comments: updatedComments,
          updatedAt: now,
        },
      }
    );

    return NextResponse.json({
      post: mapMongoPostToAppPost(
        { ...doc, comments: updatedComments, updatedAt: now },
        authUser.uuid
      ),
    });
  } catch (err) {
    console.error('PATCH /api/posts/[postId]/comments error:', err);
    return NextResponse.json(
      { error: 'Gagal menyukai komentar.' },
      { status: 500 }
    );
  }
}

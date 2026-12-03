import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import type { ReactionType } from '@/lib/types';
import {
  findMongoPostCollection,
  mapMongoPostToAppPost,
} from '@/lib/mongodb-rotator';
import { insertNotificationWithRotation } from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';

const VALID_REACTIONS = new Set<ReactionType>([
  'like',
  'love',
  'haha',
  'wow',
  'sad',
  'angry',
]);

export async function POST(
  req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]/react'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const body = (await req.json()) as Record<string, unknown>;
    const reaction = String(body.reaction ?? '') as ReactionType;

    if (!VALID_REACTIONS.has(reaction)) {
      return NextResponse.json({ error: 'Invalid reaction.' }, { status: 400 });
    }

    const located = await findMongoPostCollection(postId);
    if (!located) {
      return NextResponse.json({ notStoredInMongo: true }, { status: 404 });
    }

    const { collection, doc } = located;
    const nextReactions: Record<ReactionType, number> = {
      like: doc.reactions?.like ?? 0,
      love: doc.reactions?.love ?? 0,
      haha: doc.reactions?.haha ?? 0,
      wow: doc.reactions?.wow ?? 0,
      sad: doc.reactions?.sad ?? 0,
      angry: doc.reactions?.angry ?? 0,
    };
    const nextReactionByUser = { ...(doc.reactionByUser || {}) };
    const prevReaction = nextReactionByUser[authUser.uuid];

    if (prevReaction === reaction) {
      nextReactions[reaction] = Math.max(0, nextReactions[reaction] - 1);
      delete nextReactionByUser[authUser.uuid];
    } else {
      if (prevReaction && nextReactions[prevReaction] !== undefined) {
        nextReactions[prevReaction] = Math.max(
          0,
          nextReactions[prevReaction] - 1
        );
      }
      nextReactions[reaction] = (nextReactions[reaction] || 0) + 1;
      nextReactionByUser[authUser.uuid] = reaction;
    }

    const updatedAt = new Date();
    await collection.updateOne(
      { postId },
      {
        $set: {
          reactions: nextReactions,
          reactionByUser: nextReactionByUser,
          updatedAt,
        },
      }
    );

    const updatedDoc = {
      ...doc,
      reactions: nextReactions,
      reactionByUser: nextReactionByUser,
      updatedAt,
    };

    if (prevReaction !== reaction && doc.authorId !== authUser.uuid) {
      const actor = mapDbUserToAppUser(authUser);
      const notif = await insertNotificationWithRotation({
        recipientId: doc.authorId,
        actorId: actor.id,
        actorName: actor.name,
        actorAvatar: actor.avatar,
        text: `memberikan reaksi ${reaction} pada postingan Anda.`,
        type: 'like',
      });
      if (notif) {
        await triggerPusherEvent(
          getUserPusherChannel(doc.authorId),
          'notification:new',
          notif
        );
      }
    }

    return NextResponse.json({
      post: mapMongoPostToAppPost(updatedDoc, authUser.uuid),
    });
  } catch (err) {
    console.error('POST /api/posts/[postId]/react error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui reaksi.' },
      { status: 500 }
    );
  }
}

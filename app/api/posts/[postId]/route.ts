import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import {
  findMongoPostCollection,
  mapMongoPostToAppPost,
} from '@/lib/mongodb-rotator';

export async function PATCH(
  _req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const located = await findMongoPostCollection(postId);
    if (!located) {
      return NextResponse.json({ notStoredInMongo: true }, { status: 404 });
    }

    const { collection, doc } = located;
    const savedBy = Array.isArray(doc.savedBy) ? [...doc.savedBy] : [];
    const idx = savedBy.indexOf(authUser.uuid);
    if (idx >= 0) {
      savedBy.splice(idx, 1);
    } else {
      savedBy.push(authUser.uuid);
    }

    const updatedAt = new Date();
    await collection.updateOne(
      { postId },
      { $set: { savedBy, updatedAt } }
    );

    return NextResponse.json({
      post: mapMongoPostToAppPost({ ...doc, savedBy, updatedAt }, authUser.uuid),
    });
  } catch (err) {
    console.error('PATCH /api/posts/[postId] error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan postingan.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<'/api/posts/[postId]'>
) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await ctx.params;
    const located = await findMongoPostCollection(postId);
    if (!located) {
      return NextResponse.json({ notStoredInMongo: true }, { status: 404 });
    }

    const { collection, doc } = located;
    if (doc.authorId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Anda tidak berhak menghapus postingan ini.' },
        { status: 403 }
      );
    }

    await collection.deleteOne({ postId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/posts/[postId] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus postingan.' },
      { status: 500 }
    );
  }
}

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import type { AudienceType } from '@/lib/types';
import {
  insertPostWithRotation,
  listAllMongoPosts,
  mapMongoPostToAppPost,
} from '@/lib/mongodb-rotator';

const VALID_AUDIENCES = new Set<AudienceType>(['Public', 'Friends', 'Only Me']);

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const docs = await listAllMongoPosts();
    const visible = docs.filter(
      (d) => d.audience !== 'Only Me' || d.authorId === authUser.uuid
    );

    const posts = visible.map((d) => mapMongoPostToAppPost(d, authUser.uuid));

    return NextResponse.json(
      { posts },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/posts error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat postingan.' },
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
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 5000) : '';
    const image =
      typeof body.image === 'string' && body.image.trim()
        ? body.image.trim()
        : undefined;
    const groupId =
      typeof body.groupId === 'string' && body.groupId.trim()
        ? body.groupId.trim().slice(0, 120)
        : undefined;
    const groupName =
      typeof body.groupName === 'string' && body.groupName.trim()
        ? body.groupName.trim().slice(0, 120)
        : undefined;
    const pageId =
      typeof body.pageId === 'string' && body.pageId.trim()
        ? body.pageId.trim().slice(0, 120)
        : undefined;
    const feeling =
      typeof body.feeling === 'string' && body.feeling.trim()
        ? body.feeling.trim().slice(0, 100)
        : undefined;
    const taggedFriends = Array.isArray(body.taggedFriends)
      ? body.taggedFriends
          .map((item) => String(item).trim())
          .filter(Boolean)
          .slice(0, 20)
      : undefined;
    const audienceRaw = String(body.audience ?? 'Public') as AudienceType;
    const audience = VALID_AUDIENCES.has(audienceRaw) ? audienceRaw : 'Public';

    if (!text && !image) {
      return NextResponse.json(
        { error: 'Teks postingan atau gambar tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const appAuthor = mapDbUserToAppUser(authUser);
    const now = new Date();

    const created = await insertPostWithRotation({
      postId: `post-${crypto.randomUUID()}`,
      authorId: appAuthor.id,
      authorName: appAuthor.name,
      authorAvatar: appAuthor.avatar,
      ...(groupId ? { groupId } : {}),
      ...(groupName ? { groupName } : {}),
      ...(pageId ? { pageId } : {}),
      ...(feeling ? { feeling } : {}),
      ...(taggedFriends && taggedFriends.length > 0 ? { taggedFriends } : {}),
      audience,
      text,
      ...(image ? { image } : {}),
      reactions: { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
      reactionByUser: {},
      comments: [],
      shares: 0,
      savedBy: [],
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      { post: mapMongoPostToAppPost(created, authUser.uuid) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/posts error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan postingan ke database.' },
      { status: 500 }
    );
  }
}

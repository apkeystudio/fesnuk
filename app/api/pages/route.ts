import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  findFanPageCollection,
  insertFanPageWithRotation,
  listAllFanPages,
  makeDefaultAvatarDataUrl,
  mapMongoFanPageToItem,
  PAGE_COVER_PRESETS,
} from '@/lib/mongodb-community';
import {
  getCollectionForServer,
  getConfiguredMongoServers,
  listAllMongoPosts,
  mapMongoPostToAppPost,
  type MongoPostDoc,
} from '@/lib/mongodb-rotator';
import { insertNotificationWithRotation } from '@/lib/mongodb-chat';
import { getUserPusherChannel, triggerPusherEvent } from '@/lib/pusher-rotator';

function normalizeUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 300);
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [pageDocs, postDocs] = await Promise.all([
      listAllFanPages(),
      listAllMongoPosts(),
    ]);

    const pages = pageDocs.map((doc) => mapMongoFanPageToItem(doc, authUser.uuid));
    const pagePosts = postDocs
      .filter((p) => Boolean(p.pageId))
      .map((p) => mapMongoPostToAppPost(p, authUser.uuid));

    return NextResponse.json(
      { pages, posts: pagePosts },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/pages error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar Fanspage.' },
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
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : 'Kreator Digital';
    const description =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 1500)
        : '';
    const usernameRaw =
      typeof body.username === 'string' ? body.username.trim().slice(0, 32) : '';

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Nama Fanspage minimal 2 karakter.' },
        { status: 400 }
      );
    }

    const cleanUsername = usernameRaw
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '')
      .slice(0, 28);

    const avatar =
      typeof body.avatar === 'string' && body.avatar.trim()
        ? body.avatar.trim()
        : makeDefaultAvatarDataUrl(name, '#1877f2');

    const coverImage =
      typeof body.coverImage === 'string' && body.coverImage.trim()
        ? body.coverImage.trim()
        : PAGE_COVER_PRESETS[Math.floor(Math.random() * PAGE_COVER_PRESETS.length)];

    const website = normalizeUrl(body.website);
    const location =
      typeof body.location === 'string' && body.location.trim()
        ? body.location.trim().slice(0, 120)
        : undefined;
    const phone =
      typeof body.phone === 'string' && body.phone.trim()
        ? body.phone.trim().slice(0, 40)
        : undefined;
    const email =
      typeof body.email === 'string' && body.email.trim()
        ? body.email.trim().slice(0, 120)
        : undefined;

    const appUser = mapDbUserToAppUser(authUser);

    const created = await insertFanPageWithRotation({
      name,
      username: cleanUsername || name.toLowerCase().replace(/[^a-z0-9]+/g, ''),
      category,
      description,
      avatar,
      coverImage,
      ...(website ? { website } : {}),
      ...(location ? { location } : {}),
      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
      ownerId: appUser.id,
      ownerName: appUser.name,
      ownerAvatar: appUser.avatar,
      ownerUsername: appUser.username,
      verified: false,
      likedBy: [appUser.id],
      followerIds: [appUser.id],
    });

    return NextResponse.json(
      { page: mapMongoFanPageToItem(created, authUser.uuid) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/pages error:', err);
    return NextResponse.json(
      { error: 'Gagal membuat Fanspage di MongoDB.' },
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
    const pageId = typeof body.pageId === 'string' ? body.pageId.trim() : '';
    const action = typeof body.action === 'string' ? body.action.trim() : '';

    if (!pageId) {
      return NextResponse.json(
        { error: 'ID Fanspage wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findFanPageCollection(pageId);
    if (!found) {
      return NextResponse.json(
        { error: 'Fanspage tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = found;
    const appUser = mapDbUserToAppUser(authUser);
    const now = new Date();

    if (action === 'toggle_like' || action === 'toggle_follow') {
      const likedSet = new Set<string>(Array.isArray(doc.likedBy) ? doc.likedBy : []);
      const followerSet = new Set<string>(
        Array.isArray(doc.followerIds) ? doc.followerIds : []
      );

      let isNowActive = false;
      if (action === 'toggle_like') {
        if (likedSet.has(authUser.uuid)) {
          likedSet.delete(authUser.uuid);
          followerSet.delete(authUser.uuid);
          isNowActive = false;
        } else {
          likedSet.add(authUser.uuid);
          followerSet.add(authUser.uuid);
          isNowActive = true;
        }
      } else {
        if (followerSet.has(authUser.uuid)) {
          followerSet.delete(authUser.uuid);
          isNowActive = false;
        } else {
          followerSet.add(authUser.uuid);
          isNowActive = true;
        }
      }

      const likedBy = Array.from(likedSet);
      const followerIds = Array.from(followerSet);

      await collection.updateOne(
        { pageId },
        {
          $set: {
            likedBy,
            followerIds,
            updatedAt: now,
          },
        }
      );

      if (isNowActive && doc.ownerId !== authUser.uuid) {
        const notif = await insertNotificationWithRotation({
          recipientId: doc.ownerId,
          actorId: appUser.id,
          actorName: appUser.name,
          actorAvatar: appUser.avatar,
          text:
            action === 'toggle_like'
              ? `menyukai Fanspage "${doc.name}".`
              : `mulai mengikuti Fanspage "${doc.name}".`,
          type: 'like',
        });
        if (notif) {
          await triggerPusherEvent(
            getUserPusherChannel(doc.ownerId),
            'new-notification',
            notif
          ).catch(() => {});
        }
      }

      const updatedDoc = { ...doc, likedBy, followerIds, updatedAt: now };
      return NextResponse.json({
        page: mapMongoFanPageToItem(updatedDoc, authUser.uuid),
      });
    }

    if (action === 'update') {
      if (doc.ownerId !== authUser.uuid) {
        return NextResponse.json(
          { error: 'Hanya pemilik Fanspage yang dapat mengedit halaman ini.' },
          { status: 403 }
        );
      }

      const name =
        typeof body.name === 'string' && body.name.trim().length >= 2
          ? body.name.trim().slice(0, 100)
          : doc.name;
      const username =
        typeof body.username === 'string' && body.username.trim()
          ? body.username
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9.]/g, '')
              .slice(0, 28) || doc.username
          : doc.username;
      const category =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 60)
          : doc.category;
      const description =
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 1500)
          : doc.description;
      const avatar =
        typeof body.avatar === 'string' && body.avatar.trim()
          ? body.avatar.trim()
          : doc.avatar;
      const coverImage =
        typeof body.coverImage === 'string' && body.coverImage.trim()
          ? body.coverImage.trim()
          : doc.coverImage;
      const website =
        body.website === '' ? undefined : normalizeUrl(body.website) ?? doc.website;
      const location =
        typeof body.location === 'string'
          ? body.location.trim().slice(0, 120) || undefined
          : doc.location;
      const phone =
        typeof body.phone === 'string'
          ? body.phone.trim().slice(0, 40) || undefined
          : doc.phone;
      const email =
        typeof body.email === 'string'
          ? body.email.trim().slice(0, 120) || undefined
          : doc.email;

      const patchSet = {
        name,
        username,
        category,
        description,
        avatar,
        coverImage,
        website,
        location,
        phone,
        email,
        updatedAt: now,
      };

      await collection.updateOne({ pageId }, { $set: patchSet });

      return NextResponse.json({
        page: mapMongoFanPageToItem({ ...doc, ...patchSet }, authUser.uuid),
      });
    }

    return NextResponse.json(
      { error: 'Aksi PATCH tidak dikenali.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('PATCH /api/pages error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui Fanspage.' },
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

    const url = new URL(req.url);
    const pageId = url.searchParams.get('pageId')?.trim() || '';
    if (!pageId) {
      return NextResponse.json(
        { error: 'ID Fanspage wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findFanPageCollection(pageId);
    if (!found) {
      return NextResponse.json(
        { error: 'Fanspage tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (found.doc.ownerId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki izin menghapus Fanspage ini.' },
        { status: 403 }
      );
    }

    await found.collection.deleteOne({ pageId });

    // Clean up posts belonging to this Fanspage across shards
    const servers = await getConfiguredMongoServers();
    await Promise.allSettled(
      servers.map(async (server) => {
        const postsCol = await getCollectionForServer<MongoPostDoc>(server, 'posts');
        await postsCol.deleteMany({ pageId });
      })
    );

    return NextResponse.json({ deletedId: pageId });
  } catch (err) {
    console.error('DELETE /api/pages error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus Fanspage.' },
      { status: 500 }
    );
  }
}

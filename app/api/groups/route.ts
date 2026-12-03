import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  findGroupCollection,
  GROUP_COVER_PRESETS,
  insertGroupWithRotation,
  listAllGroups,
  mapMongoGroupToItem,
  type MongoGroupMemberDoc,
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

function parseRules(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item).trim())
      .filter(Boolean)
      .slice(0, 10);
  }
  if (typeof raw === 'string') {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);
  }
  return [
    'Bersikap sopan dan saling menghargai sesama anggota.',
    'Dilarang spam, promosi berlebihan, atau tautan mencurigakan.',
    'Bagikan diskusi yang relevan dengan topik grup.',
  ];
}

export async function GET() {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [groupDocs, postDocs] = await Promise.all([
      listAllGroups(),
      listAllMongoPosts(),
    ]);

    const postsCountMap = new Map<string, number>();
    const memberGroupIds = new Set<string>();
    const publicGroupIds = new Set<string>();

    for (const g of groupDocs) {
      const isMember = (g.members || []).some((m) => m.userId === authUser.uuid);
      if (isMember) memberGroupIds.add(g.groupId);
      if (g.privacy !== 'Private') publicGroupIds.add(g.groupId);
    }

    for (const p of postDocs) {
      if (p.groupId) {
        postsCountMap.set(p.groupId, (postsCountMap.get(p.groupId) ?? 0) + 1);
      }
    }

    const groups = groupDocs.map((doc) =>
      mapMongoGroupToItem(doc, authUser.uuid, postsCountMap)
    );

    const groupPosts = postDocs
      .filter(
        (p) =>
          Boolean(p.groupId) &&
          (memberGroupIds.has(p.groupId as string) ||
            publicGroupIds.has(p.groupId as string))
      )
      .map((p) => mapMongoPostToAppPost(p, authUser.uuid));

    return NextResponse.json(
      { groups, posts: groupPosts },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/groups error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar Grup.' },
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
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const privacy = body.privacy === 'Private' ? 'Private' : 'Public';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : 'Komunitas & Hobi';
    const description =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 1500)
        : '';
    const location =
      typeof body.location === 'string' && body.location.trim()
        ? body.location.trim().slice(0, 120)
        : undefined;
    const coverImage =
      typeof body.coverImage === 'string' && body.coverImage.trim()
        ? body.coverImage.trim()
        : GROUP_COVER_PRESETS[
            Math.floor(Math.random() * GROUP_COVER_PRESETS.length)
          ];
    const rules = parseRules(body.rules);

    if (name.length < 3) {
      return NextResponse.json(
        { error: 'Nama Grup minimal 3 karakter.' },
        { status: 400 }
      );
    }

    const appUser = mapDbUserToAppUser(authUser);
    const now = new Date();
    const ownerMember: MongoGroupMemberDoc = {
      userId: appUser.id,
      name: appUser.name,
      avatar: appUser.avatar,
      username: appUser.username,
      role: 'admin',
      joinedAt: now,
    };

    const created = await insertGroupWithRotation({
      name,
      privacy,
      category,
      description,
      ...(location ? { location } : {}),
      coverImage,
      rules,
      ownerId: appUser.id,
      ownerName: appUser.name,
      ownerAvatar: appUser.avatar,
      ownerUsername: appUser.username,
      members: [ownerMember],
    });

    return NextResponse.json(
      { group: mapMongoGroupToItem(created, authUser.uuid) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/groups error:', err);
    return NextResponse.json(
      { error: 'Gagal membuat Grup di MongoDB.' },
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
    const groupId = typeof body.groupId === 'string' ? body.groupId.trim() : '';
    const action = typeof body.action === 'string' ? body.action.trim() : '';

    if (!groupId) {
      return NextResponse.json(
        { error: 'ID Grup wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findGroupCollection(groupId);
    if (!found) {
      return NextResponse.json(
        { error: 'Grup tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = found;
    const appUser = mapDbUserToAppUser(authUser);
    const now = new Date();

    if (action === 'toggle_join') {
      const existingMembers = Array.isArray(doc.members) ? [...doc.members] : [];
      const alreadyIdx = existingMembers.findIndex(
        (m) => m.userId === authUser.uuid
      );

      let joinedNow = false;
      if (alreadyIdx >= 0) {
        if (doc.ownerId === authUser.uuid) {
          return NextResponse.json(
            {
              error:
                'Pembuat grup tidak dapat keluar. Anda dapat menghapus grup jika sudah tidak diperlukan.',
            },
            { status: 400 }
          );
        }
        existingMembers.splice(alreadyIdx, 1);
      } else {
        existingMembers.unshift({
          userId: appUser.id,
          name: appUser.name,
          avatar: appUser.avatar,
          username: appUser.username,
          role: 'member',
          joinedAt: now,
        });
        joinedNow = true;
      }

      await collection.updateOne(
        { groupId },
        {
          $set: {
            members: existingMembers,
            updatedAt: now,
          },
        }
      );

      if (joinedNow && doc.ownerId !== authUser.uuid) {
        const notif = await insertNotificationWithRotation({
          recipientId: doc.ownerId,
          actorId: appUser.id,
          actorName: appUser.name,
          actorAvatar: appUser.avatar,
          text: `bergabung ke grup "${doc.name}".`,
          type: 'group',
        });
        if (notif) {
          await triggerPusherEvent(
            getUserPusherChannel(doc.ownerId),
            'new-notification',
            notif
          ).catch(() => {});
        }
      }

      return NextResponse.json({
        group: mapMongoGroupToItem(
          { ...doc, members: existingMembers, updatedAt: now },
          authUser.uuid
        ),
      });
    }

    if (action === 'update') {
      const isAdmin =
        doc.ownerId === authUser.uuid ||
        (doc.members || []).some(
          (m) => m.userId === authUser.uuid && m.role === 'admin'
        );
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'Hanya admin grup yang dapat mengubah pengaturan grup.' },
          { status: 403 }
        );
      }

      const name =
        typeof body.name === 'string' && body.name.trim().length >= 3
          ? body.name.trim().slice(0, 120)
          : doc.name;
      const privacy =
        body.privacy === 'Private'
          ? 'Private'
          : body.privacy === 'Public'
            ? 'Public'
            : doc.privacy;
      const category =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 60)
          : doc.category;
      const description =
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 1500)
          : doc.description;
      const location =
        typeof body.location === 'string'
          ? body.location.trim().slice(0, 120) || undefined
          : doc.location;
      const coverImage =
        typeof body.coverImage === 'string' && body.coverImage.trim()
          ? body.coverImage.trim()
          : doc.coverImage;
      const rules =
        body.rules !== undefined ? parseRules(body.rules) : doc.rules;

      const patchSet = {
        name,
        privacy,
        category,
        description,
        location,
        coverImage,
        rules,
        updatedAt: now,
      };

      await collection.updateOne({ groupId }, { $set: patchSet });

      return NextResponse.json({
        group: mapMongoGroupToItem({ ...doc, ...patchSet }, authUser.uuid),
      });
    }

    return NextResponse.json(
      { error: 'Aksi PATCH tidak dikenali.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('PATCH /api/groups error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui Grup.' },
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
    const groupId = url.searchParams.get('groupId')?.trim() || '';
    if (!groupId) {
      return NextResponse.json(
        { error: 'ID Grup wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findGroupCollection(groupId);
    if (!found) {
      return NextResponse.json(
        { error: 'Grup tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (found.doc.ownerId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Hanya pembuat grup yang dapat menghapus grup ini.' },
        { status: 403 }
      );
    }

    await found.collection.deleteOne({ groupId });

    const servers = await getConfiguredMongoServers();
    await Promise.allSettled(
      servers.map(async (server) => {
        const postsCol = await getCollectionForServer<MongoPostDoc>(server, 'posts');
        await postsCol.deleteMany({ groupId });
      })
    );

    return NextResponse.json({ deletedId: groupId });
  } catch (err) {
    console.error('DELETE /api/groups error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus Grup.' },
      { status: 500 }
    );
  }
}

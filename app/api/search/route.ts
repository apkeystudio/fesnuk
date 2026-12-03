import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import {
  listAllFanPages,
  listAllGroups,
  listAllMarketplaceListings,
  mapMongoFanPageToItem,
  mapMongoGroupToItem,
  mapMongoMarketplaceToItem,
} from '@/lib/mongodb-community';
import {
  listAllMongoPosts,
  mapMongoPostToAppPost,
} from '@/lib/mongodb-rotator';

const emptyResult = {
  users: [],
  posts: [],
  groups: [],
  pages: [],
  marketplace: [],
};

export async function GET(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const q = new URL(req.url).searchParams.get('q')?.trim().toLowerCase() || '';
    if (q.length < 2) return NextResponse.json(emptyResult);

    const [dbUsers, postDocs, groupDocs, pageDocs, marketplaceDocs] =
      await Promise.all([
        prisma.user.findMany({ include: { profile: true }, orderBy: { create_at: 'desc' }, take: 100 }),
        listAllMongoPosts(),
        listAllGroups(),
        listAllFanPages(),
        listAllMarketplaceListings(),
      ]);

    const users = dbUsers
      .map(mapDbUserToAppUser)
      .filter((user) =>
        [user.name, user.username || '', user.email, user.location]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6)
      .map((user) => ({
        id: user.id,
        name: user.name,
        username: user.username,
        avatar: user.avatar,
        work: user.work,
        location: user.location,
      }));

    const posts = postDocs
      .map((doc) => mapMongoPostToAppPost(doc, authUser.uuid))
      .filter((post) =>
        [post.text, post.authorName, post.groupName || '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6)
      .map((post) => ({
        id: post.id,
        authorName: post.authorName,
        authorAvatar: post.authorAvatar,
        text: post.text,
        groupName: post.groupName,
      }));

    const groups = groupDocs
      .map((doc) => mapMongoGroupToItem(doc, authUser.uuid))
      .filter((group) =>
        [group.name, group.category, group.description, group.location || '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5)
      .map((group) => ({
        id: group.id,
        name: group.name,
        category: group.category,
        coverImage: group.coverImage,
        membersCount: group.membersCount,
      }));

    const pages = pageDocs
      .map((doc) => mapMongoFanPageToItem(doc, authUser.uuid))
      .filter((page) =>
        [page.name, page.username, page.category, page.description, page.location || '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5)
      .map((page) => ({
        id: page.id,
        name: page.name,
        username: page.username,
        category: page.category,
        avatar: page.avatar,
        verified: page.verified,
      }));

    const marketplace = marketplaceDocs
      .map((doc) => mapMongoMarketplaceToItem(doc, authUser.uuid))
      .filter((item) =>
        [item.title, item.category, item.description, item.location]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        title: item.title,
        price: item.price,
        location: item.location,
        image: item.images[0],
      }));

    return NextResponse.json(
      { users, posts, groups, pages, marketplace },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/search error:', err);
    return NextResponse.json(emptyResult, { status: 200 });
  }
}

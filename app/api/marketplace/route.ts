import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { mapDbUserToAppUser } from '@/lib/user-mapper';
import type { MarketplaceCondition } from '@/lib/types';
import {
  findMarketplaceCollection,
  insertMarketplaceWithRotation,
  listAllMarketplaceListings,
  mapMongoMarketplaceToItem,
  MARKETPLACE_IMAGE_PRESETS,
} from '@/lib/mongodb-community';

const VALID_CONDITIONS = new Set<MarketplaceCondition>([
  'Baru',
  'Bekas - Seperti Baru',
  'Bekas - Baik',
  'Bekas - Cukup Baik',
]);

export async function GET(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const category = url.searchParams.get('category')?.trim() || '';
    const location = url.searchParams.get('location')?.trim().toLowerCase() || '';
    const q = url.searchParams.get('q')?.trim().toLowerCase() || '';
    const minPriceRaw = url.searchParams.get('minPrice');
    const maxPriceRaw = url.searchParams.get('maxPrice');
    const sort = url.searchParams.get('sort') || 'newest';

    const minPrice = minPriceRaw ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;

    const docs = await listAllMarketplaceListings();
    let items = docs.map((d) => mapMongoMarketplaceToItem(d, authUser.uuid));

    if (category && category !== 'Semua') {
      items = items.filter((item) => item.category === category);
    }
    if (location) {
      items = items.filter((item) =>
        item.location.toLowerCase().includes(location)
      );
    }
    if (q) {
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      );
    }
    if (minPrice !== null && Number.isFinite(minPrice)) {
      items = items.filter((item) => item.price >= minPrice);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      items = items.filter((item) => item.price <= maxPrice);
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.price - a.price);
    }

    return NextResponse.json(
      { listings: items },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('GET /api/marketplace error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar Marketplace.' },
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
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const priceNum = Number(body.price);
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : 'Elektronik';
    const conditionRaw = String(body.condition ?? 'Bekas - Baik') as MarketplaceCondition;
    const condition = VALID_CONDITIONS.has(conditionRaw)
      ? conditionRaw
      : 'Bekas - Baik';
    const location =
      typeof body.location === 'string' && body.location.trim()
        ? body.location.trim().slice(0, 100)
        : 'Jakarta';
    const description =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 2000)
        : '';

    const images = Array.isArray(body.images)
      ? body.images
          .map((item) => String(item).trim())
          .filter(Boolean)
          .slice(0, 6)
      : [];

    if (title.length < 3) {
      return NextResponse.json(
        { error: 'Judul produk minimal 3 karakter.' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(priceNum) || priceNum < 0) {
      return NextResponse.json(
        { error: 'Harga produk tidak valid.' },
        { status: 400 }
      );
    }

    const appUser = mapDbUserToAppUser(authUser);
    const created = await insertMarketplaceWithRotation({
      title,
      price: Math.round(priceNum),
      category,
      condition,
      location,
      description,
      images:
        images.length > 0
          ? images
          : [
              MARKETPLACE_IMAGE_PRESETS[
                Math.floor(Math.random() * MARKETPLACE_IMAGE_PRESETS.length)
              ],
            ],
      sellerId: appUser.id,
      sellerName: appUser.name,
      sellerAvatar: appUser.avatar,
      sellerUsername: appUser.username,
      status: 'available',
      savedBy: [],
    });

    return NextResponse.json(
      { item: mapMongoMarketplaceToItem(created, authUser.uuid) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/marketplace error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan produk ke Marketplace MongoDB.' },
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
    const listingId =
      typeof body.listingId === 'string' ? body.listingId.trim() : '';
    const action = typeof body.action === 'string' ? body.action.trim() : '';

    if (!listingId) {
      return NextResponse.json(
        { error: 'ID produk wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findMarketplaceCollection(listingId);
    if (!found) {
      return NextResponse.json(
        { error: 'Produk tidak ditemukan.' },
        { status: 404 }
      );
    }

    const { collection, doc } = found;
    const now = new Date();

    if (action === 'toggle_save') {
      const savedSet = new Set<string>(Array.isArray(doc.savedBy) ? doc.savedBy : []);
      if (savedSet.has(authUser.uuid)) {
        savedSet.delete(authUser.uuid);
      } else {
        savedSet.add(authUser.uuid);
      }
      const savedBy = Array.from(savedSet);

      await collection.updateOne(
        { listingId },
        { $set: { savedBy, updatedAt: now } }
      );

      return NextResponse.json({
        item: mapMongoMarketplaceToItem({ ...doc, savedBy, updatedAt: now }, authUser.uuid),
      });
    }

    if (doc.sellerId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Hanya penjual yang dapat mengubah iklan produk ini.' },
        { status: 403 }
      );
    }

    if (action === 'toggle_sold') {
      const status = doc.status === 'sold' ? 'available' : 'sold';
      await collection.updateOne(
        { listingId },
        { $set: { status, updatedAt: now } }
      );
      return NextResponse.json({
        item: mapMongoMarketplaceToItem({ ...doc, status, updatedAt: now }, authUser.uuid),
      });
    }

    if (action === 'update') {
      const title =
        typeof body.title === 'string' && body.title.trim().length >= 3
          ? body.title.trim().slice(0, 120)
          : doc.title;
      const parsedPrice = Number(body.price);
      const price =
        body.price !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
          ? Math.round(parsedPrice)
          : doc.price;
      const category =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 60)
          : doc.category;
      const conditionRaw = String(body.condition ?? doc.condition) as MarketplaceCondition;
      const condition = VALID_CONDITIONS.has(conditionRaw)
        ? conditionRaw
        : doc.condition;
      const location =
        typeof body.location === 'string' && body.location.trim()
          ? body.location.trim().slice(0, 100)
          : doc.location;
      const description =
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 2000)
          : doc.description;
      const images = Array.isArray(body.images)
        ? body.images
            .map((item) => String(item).trim())
            .filter(Boolean)
            .slice(0, 6)
        : doc.images;

      const patchSet = {
        title,
        price,
        category,
        condition,
        location,
        description,
        images: images.length > 0 ? images : doc.images,
        updatedAt: now,
      };

      await collection.updateOne({ listingId }, { $set: patchSet });

      return NextResponse.json({
        item: mapMongoMarketplaceToItem({ ...doc, ...patchSet }, authUser.uuid),
      });
    }

    return NextResponse.json(
      { error: 'Aksi PATCH tidak dikenali.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('PATCH /api/marketplace error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui produk Marketplace.' },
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
    const listingId = url.searchParams.get('listingId')?.trim() || '';
    if (!listingId) {
      return NextResponse.json(
        { error: 'ID produk wajib diisi.' },
        { status: 400 }
      );
    }

    const found = await findMarketplaceCollection(listingId);
    if (!found) {
      return NextResponse.json(
        { error: 'Produk tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (found.doc.sellerId !== authUser.uuid) {
      return NextResponse.json(
        { error: 'Hanya penjual yang dapat menghapus produk ini.' },
        { status: 403 }
      );
    }

    await found.collection.deleteOne({ listingId });
    return NextResponse.json({ deletedId: listingId });
  } catch (err) {
    console.error('DELETE /api/marketplace error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus produk Marketplace.' },
      { status: 500 }
    );
  }
}

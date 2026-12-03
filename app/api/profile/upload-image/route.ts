import { NextResponse } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { uploadToRotatedImagekit } from '@/lib/imagekit-rotator';
import { prisma } from '@/lib/prisma';
import { mapDbUserToAppUser } from '@/lib/user-mapper';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  try {
    const authUser = await getAuthenticatedDbUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const kindRaw = String(formData.get('kind') ?? 'avatar').toLowerCase();
    const saveImmediately =
      String(formData.get('save') ?? 'true').toLowerCase() !== 'false';

    if (kindRaw !== 'avatar' && kindRaw !== 'banner' && kindRaw !== 'media') {
      return NextResponse.json(
        { error: 'Invalid upload kind. Must be "avatar", "banner", or "media".' },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'File gambar wajib dipilih.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Format gambar harus JPG, PNG, WEBP, atau GIF.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file maksimal 5 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const safeUsername = authUser.username.replace(/[^a-z0-9_-]/gi, '') || 'user';
    const fileName = `${kindRaw}-${safeUsername}-${Date.now()}.${ext}`;
    const folder =
      kindRaw === 'avatar'
        ? '/fesnuk/avatars'
        : kindRaw === 'banner'
          ? '/fesnuk/banners'
          : '/fesnuk/media';

    const uploaded = await uploadToRotatedImagekit({
      buffer,
      mimeType: file.type,
      fileName,
      folder,
    });

    let updatedUser = authUser;
    if (saveImmediately && (kindRaw === 'avatar' || kindRaw === 'banner')) {
      await prisma.userProfile.upsert({
        where: { user_uuid: authUser.uuid },
        update:
          kindRaw === 'avatar'
            ? { profile_picture: uploaded.url }
            : { banner_picture: uploaded.url },
        create: {
          user_uuid: authUser.uuid,
          ...(kindRaw === 'avatar'
            ? { profile_picture: uploaded.url }
            : { banner_picture: uploaded.url }),
        },
      });

      const refreshed = await prisma.user.findUnique({
        where: { uuid: authUser.uuid },
        include: { profile: true },
      });
      if (refreshed) {
        updatedUser = refreshed;
      }
    }

    return NextResponse.json({
      url: uploaded.url,
      user: mapDbUserToAppUser(updatedUser),
    });
  } catch (err) {
    console.error('ImageKit upload error:', err);
    return NextResponse.json(
      { error: 'Gagal mengunggah gambar. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}

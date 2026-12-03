import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Provider = 'cloudinary' | 'imagekit';
type RouteContext = { params: Promise<{ provider: string }> };

function getProvider(value: string): Provider | null {
  return value === 'cloudinary' || value === 'imagekit' ? value : null;
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

async function authenticate() {
  const user = await getAuthenticatedDbUser();
  if (!user) return { response: NextResponse.json({ error: 'Unauthorized.' }, { status: 401 }) };
  return { user };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const provider = getProvider((await params).provider);
  if (!provider) return NextResponse.json({ error: 'Unknown server provider.' }, { status: 404 });
  const auth = await authenticate();
  if ('response' in auth) return auth.response;
  const items = provider === 'cloudinary'
    ? await prisma.cloudinaryApi.findMany({ where: { user_uuid: auth.user.uuid }, orderBy: { create_at: 'desc' } })
    : await prisma.imagekitUserApi.findMany({ where: { user_uuid: auth.user.uuid }, orderBy: { create_at: 'desc' } });
  return NextResponse.json({ items });
}

export async function POST(request: Request, { params }: RouteContext) {
  const provider = getProvider((await params).provider);
  if (!provider) return NextResponse.json({ error: 'Unknown server provider.' }, { status: 404 });
  const auth = await authenticate();
  if ('response' in auth) return auth.response;
  const body = await request.json().catch(() => ({}));

  try {
    const fields = provider === 'cloudinary'
      ? [body.cloud_name, body.api_key, body.api_secret, body.api_environment_variable]
      : [body.name, body.url_imagekit, body.public_key, body.secret_key];
    if (fields.some((value) => !text(value))) {
      return NextResponse.json({ error: 'Semua field konfigurasi wajib diisi.' }, { status: 400 });
    }
    const item = provider === 'cloudinary'
      ? await prisma.cloudinaryApi.create({ data: { user_uuid: auth.user.uuid, cloud_name: text(body.cloud_name), api_key: text(body.api_key), api_secret: text(body.api_secret), api_environment_variable: text(body.api_environment_variable) } })
      : await prisma.imagekitUserApi.create({ data: { user_uuid: auth.user.uuid, name: text(body.name), url_imagekit: text(body.url_imagekit), public_key: text(body.public_key), secret_key: text(body.secret_key) } });
    revalidatePath('/server');
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error(`POST ${provider} server config error:`, error);
    return NextResponse.json({ error: 'Konfigurasi server gagal disimpan.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const provider = getProvider((await params).provider);
  if (!provider) return NextResponse.json({ error: 'Unknown server provider.' }, { status: 404 });
  const auth = await authenticate();
  if ('response' in auth) return auth.response;
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'ID konfigurasi tidak valid.' }, { status: 400 });
  const fields = provider === 'cloudinary'
    ? [body.cloud_name, body.api_key, body.api_secret, body.api_environment_variable]
    : [body.name, body.url_imagekit, body.public_key, body.secret_key];
  if (fields.some((value) => !text(value))) {
    return NextResponse.json({ error: 'Semua field konfigurasi wajib diisi.' }, { status: 400 });
  }

  try {
    const result = provider === 'cloudinary'
      ? await prisma.cloudinaryApi.updateMany({ where: { id, user_uuid: auth.user.uuid }, data: { cloud_name: text(body.cloud_name), api_key: text(body.api_key), api_secret: text(body.api_secret), api_environment_variable: text(body.api_environment_variable) } })
      : await prisma.imagekitUserApi.updateMany({ where: { id, user_uuid: auth.user.uuid }, data: { name: text(body.name), url_imagekit: text(body.url_imagekit), public_key: text(body.public_key), secret_key: text(body.secret_key) } });
    if (result.count === 0) return NextResponse.json({ error: 'Konfigurasi tidak ditemukan.' }, { status: 404 });
    revalidatePath('/server');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`PATCH ${provider} server config error:`, error);
    return NextResponse.json({ error: 'Konfigurasi server gagal diperbarui.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const provider = getProvider((await params).provider);
  if (!provider) return NextResponse.json({ error: 'Unknown server provider.' }, { status: 404 });
  const auth = await authenticate();
  if ('response' in auth) return auth.response;
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'ID konfigurasi tidak valid.' }, { status: 400 });
  const result = provider === 'cloudinary'
    ? await prisma.cloudinaryApi.deleteMany({ where: { id, user_uuid: auth.user.uuid } })
    : await prisma.imagekitUserApi.deleteMany({ where: { id, user_uuid: auth.user.uuid } });
  if (result.count === 0) return NextResponse.json({ error: 'Konfigurasi tidak ditemukan.' }, { status: 404 });
  revalidatePath('/server');
  return NextResponse.json({ success: true });
}

import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getAuthenticatedDbUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ServerSetupClient from '@/components/server/ServerSetupClient';

export const instant = false;

export default async function ServerSetupPage() {
  await connection();
  const user = await getAuthenticatedDbUser();
  if (!user) redirect('/login');

  const [cloudinary, imagekit] = await Promise.all([
    prisma.cloudinaryApi.findMany({ where: { user_uuid: user.uuid }, orderBy: { create_at: 'desc' } }),
    prisma.imagekitUserApi.findMany({ where: { user_uuid: user.uuid }, orderBy: { create_at: 'desc' } }),
  ]);

  return (
    <ServerSetupClient
      currentUser={{ name: `${user.first_name} ${user.last_name}`.trim(), avatar: user.profile?.profile_picture || '' }}
      initialCloudinary={cloudinary.map((item) => ({ ...item, create_at: item.create_at.toISOString(), update_at: item.update_at.toISOString() }))}
      initialImagekit={imagekit.map((item) => ({ ...item, create_at: item.create_at.toISOString(), update_at: item.update_at.toISOString() }))}
    />
  );
}

import type { User as PrismaUser, UserProfile as PrismaProfile } from '@prisma/client';
import type { RelationshipStatusValue, User } from './types';
import { makeAvatar, makeIllustration } from './avatar';

export type DbUserWithProfile = PrismaUser & {
  profile: PrismaProfile | null;
};

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatBirthday(date: Date): string {
  const month = MONTH_NAMES[date.getUTCMonth()] || 'Jan';
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  return `${month} ${day}, ${year}`;
}

export function mapDbUserToAppUser(dbUser: DbUserWithProfile): User {
  const initials =
    `${dbUser.first_name[0] || 'F'}${dbUser.last_name[0] || 'U'}`.toUpperCase();
  const profile = dbUser.profile;
  const birthDate = new Date(dbUser.birth_day);

  return {
    id: dbUser.uuid,
    username: dbUser.username,
    phone: dbUser.phone,
    firstName: dbUser.first_name,
    lastName: dbUser.last_name,
    name: `${dbUser.first_name} ${dbUser.last_name}`.trim(),
    email: dbUser.email,
    avatar:
      profile?.profile_picture ||
      makeAvatar(initials, '#4267b2', '#1d3557', '#ffffff', 'person'),
    coverPhoto:
      profile?.banner_picture ||
      makeIllustration(
        `Welcome, ${dbUser.first_name}!`,
        'Your Fesnuk Timeline',
        '#3b5998',
        '#1d3557'
      ),
    bio: profile?.bio || 'New on Fesnuk! Happy to connect with friends.',
    work:
      profile?.workplace && profile?.job_title
        ? `${profile.job_title} at ${profile.workplace}`
        : profile?.workplace || profile?.job_title || 'Fesnuk Member',
    education: profile?.education || 'Add education',
    location: profile?.current_city || 'Indonesia',
    hometown: profile?.hometown || 'Add hometown',
    birthday: formatBirthday(birthDate),
    birthDateIso: Number.isNaN(birthDate.getTime())
      ? '1999-01-01'
      : birthDate.toISOString().slice(0, 10),
    website: profile?.website ?? null,
    workplace: profile?.workplace ?? null,
    jobTitle: profile?.job_title ?? null,
    relationshipStatus:
      (profile?.relationship_status as RelationshipStatusValue | null) ?? null,
    rawBio: profile?.bio ?? null,
    rawEducation: profile?.education ?? null,
    rawLocation: profile?.current_city ?? null,
    rawHometown: profile?.hometown ?? null,
    gender: dbUser.gender === 'female' ? 'Female' : 'Male',
    isOnline: true,
    friendsCount: 428,
  };
}

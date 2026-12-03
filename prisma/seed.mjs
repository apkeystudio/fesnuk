import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: 'ayaz@fesnuk.com' },
  });

  if (existing) {
    console.log('Demo user ayaz@fesnuk.com already exists:', existing.uuid);
    return;
  }

  const created = await prisma.user.create({
    data: {
      username: 'ayaz.uddin',
      email: 'ayaz@fesnuk.com',
      password_hash: hashPassword('password123'),
      phone: '081234567890',
      first_name: 'Ayaz',
      last_name: 'Uddin',
      birth_day: new Date(Date.UTC(1998, 4, 14)),
      gender: 'male',
      profile: {
        create: {
          bio: 'UI Enthusiast · FPS Gamer · Coffee & Late-Night Coding ☕🎮',
          current_city: 'Dhaka, Bangladesh',
          hometown: 'Chattogram',
          workplace: 'Fesnuk Studio',
          job_title: 'Frontend Developer',
          education: 'Computer Science',
        },
      },
    },
  });

  console.log('Seeded demo user ayaz@fesnuk.com:', created.uuid);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://yuusell:yuusell_dev@localhost:5433/yuusell_dev?schema=public',
});

const prisma = new PrismaClient({ adapter });

async function createUserWithWallet(
  email: string,
  password: string,
  role: string,
  firstName: string,
  lastName: string,
  companyName?: string,
) {
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: role as
        | 'SUPER_ADMIN'
        | 'ADMIN'
        | 'MANAGER'
        | 'WAREHOUSE'
        | 'DRIVER'
        | 'CUSTOMER',
      firstName,
      lastName,
      isActive: true,
    },
    create: {
      email,
      passwordHash,
      role: role as
        | 'SUPER_ADMIN'
        | 'ADMIN'
        | 'MANAGER'
        | 'WAREHOUSE'
        | 'DRIVER'
        | 'CUSTOMER',
      firstName,
      lastName,
      isActive: true,
    },
  });

  // Create wallet if it doesn't exist
  await prisma.wallet.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      balance: 10.0,
      bonusBalance: 10.0,
      currency: 'USD',
    },
  });

  // Create Customer profile for CUSTOMER role users
  if (role === 'CUSTOMER') {
    await prisma.customer.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        companyName: companyName ?? null,
      },
    });
  }

  console.log(`✅ ${role} created: ${email}`);
  return user;
}

async function main() {
  console.log('🌱 Seeding database...');

  await createUserWithWallet(
    'admin@yuusell.com',
    'Admin@123456',
    'SUPER_ADMIN',
    'Super',
    'Admin',
  );

  await createUserWithWallet(
    'manager@yuusell.com',
    'Manager@123456',
    'MANAGER',
    'Test',
    'Manager',
  );

  await createUserWithWallet(
    'customer@yuusell.com',
    'Customer@123456',
    'CUSTOMER',
    'Test',
    'Customer',
  );

  await createUserWithWallet(
    'driver@yuusell.com',
    'Driver@123456',
    'DRIVER',
    'Test',
    'Driver',
  );

  console.log('🌱 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

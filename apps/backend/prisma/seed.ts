// Seed script — run with `pnpm --filter backend seed` (after adding a "seed" bin entry).
// TODO: expand as each module lands. Currently seeds only the single Central NGO row,
// since the whole system assumes exactly one NGO hub (SRS section 3).

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const ngo = await prisma.centralNGO.upsert({
    where: { id: 'seed-central-ngo' },
    update: {},
    create: {
      id: 'seed-central-ngo',
      name: 'SharePlate Central NGO',
    },
  });

  console.log('Seeded Central NGO:', ngo.id);

  // TODO: seed a PLATFORM_ADMIN user, and a couple of demo RegisteredOrganisations
  // once auth + organisations modules are implemented.
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

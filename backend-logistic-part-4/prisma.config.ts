import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: "ts-node --project tsconfig.json -e \"require('ts-node').register(); require('./prisma/seed.ts')\"",
  },

  datasource: {
    url: process.env['DATABASE_URL']!,
  },
});

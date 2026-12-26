import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect:'postgresql',
  schema:'./src/db/schema.ts',
  out:'./deploy/migrations',
  migrations:{schema:'public',table:'__classic_migrations'},
  dbCredentials:{url:process.env.DATABASE_URL || ''},
});

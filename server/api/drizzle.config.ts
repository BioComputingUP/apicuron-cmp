import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  dbCredentials: {
    // Plain path: drizzle-kit opens it with better-sqlite3 (studio, migrate, push).
    url: process.env.DB_FILE_PATH || 'data/data.sqlite',
  },
  schema: './src/database/schema/schema.ts',
  out: 'drizzle',
});

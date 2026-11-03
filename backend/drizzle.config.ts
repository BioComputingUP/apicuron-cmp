import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  dbCredentials: {
    url: 'file:' + (process.env.DB_FILE_PATH ?? './data.sqlite'),
  },
  schema: './src/database/schema/schema.ts',
  out: 'drizzle',
});

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import * as schema from '../database/schema/schema';
import { SqliteCheckpointStore } from './sqlite-checkpoint.store';

describe('SqliteCheckpointStore', () => {
  const client = createClient({ url: 'file::memory:?cache=shared' });
  const db = drizzle({ client, relations: schema.relations });
  const store = new SqliteCheckpointStore(db);

  beforeAll(() => migrate(db, { migrationsFolder: 'drizzle' }));
  afterAll(() => client.close());

  it('returns null for unknown handlers and upserts positions', async () => {
    expect(await store.getCheckpoint('A')).toBeNull();
    await store.storeCheckpoint('A', 5n);
    await store.storeCheckpoint('A', 12345678901234n);
    await store.storeCheckpoint('B', 1n);
    expect(await store.getCheckpoint('A')).toBe(12345678901234n);
    expect(await store.getCheckpoint('B')).toBe(1n);
  });
});

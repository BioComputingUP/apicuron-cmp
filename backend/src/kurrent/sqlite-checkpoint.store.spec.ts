import { openDatabase } from '../database/database.providers';
import { SqliteCheckpointStore } from './sqlite-checkpoint.store';

describe('SqliteCheckpointStore', () => {
  const db = openDatabase({
    filePath: ':memory:',
    migrationConfig: { migrationsFolder: 'drizzle' },
  });
  const store = new SqliteCheckpointStore(db);

  afterAll(() => db.$client.close());

  it('returns null for unknown handlers and upserts positions', async () => {
    expect(await store.getCheckpoint('A')).toBeNull();
    await store.storeCheckpoint('A', 5n);
    await store.storeCheckpoint('A', 12345678901234n);
    await store.storeCheckpoint('B', 1n);
    expect(await store.getCheckpoint('A')).toBe(12345678901234n);
    expect(await store.getCheckpoint('B')).toBe(1n);
  });
});

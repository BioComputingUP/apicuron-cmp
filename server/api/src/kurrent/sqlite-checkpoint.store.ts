import { ICheckpointStore } from '@biocomputingup/nestjs-kurrent';
import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { type DBClient, InjectDBClient } from '../database';
import { kurrentCheckpoints } from '../database/schema/schema';

/**
 * Persists projection/reactor checkpoints in the SQLite read-model database,
 * so subscriptions resume where they stopped instead of replaying (projections)
 * or skipping events emitted while the server was down (reactors, e.g. webhooks).
 *
 * Deleting the SQLite file resets both the read model and the checkpoints,
 * which triggers a full replay of the projections.
 */
@Injectable()
export class SqliteCheckpointStore extends ICheckpointStore {
  constructor(@InjectDBClient() private readonly db: DBClient) {
    super();
  }

  async getCheckpoint(name: string): Promise<bigint | null> {
    const [row] = await this.db
      .select()
      .from(kurrentCheckpoints)
      .where(eq(kurrentCheckpoints.name, name))
      .limit(1);
    return row ? row.position : null;
  }

  async storeCheckpoint(name: string, position: bigint): Promise<void> {
    await this.db
      .insert(kurrentCheckpoints)
      .values({ name, position, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: kurrentCheckpoints.name,
        set: { position, updatedAt: new Date() },
      });
  }
}

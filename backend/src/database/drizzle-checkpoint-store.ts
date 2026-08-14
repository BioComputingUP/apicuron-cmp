import { Injectable } from '@nestjs/common';
import { ICheckpointStore } from '@biocomputingup/nestjs-kurrent';
import { InjectDBClient, type DBClient } from './index';
import { eq } from 'drizzle-orm';
import { projectionCheckpoints } from './schema/schema';

@Injectable()
export class DrizzleCheckpointStore extends ICheckpointStore {
  constructor(@InjectDBClient() private readonly dbClient: DBClient) {
    super();
  }

  async getCheckpoint(projectionId: string): Promise<bigint | null> {
    const row = await this.dbClient.query.projectionCheckpoints.findFirst({
      where: (fields) => eq(fields.projection_name, projectionId),
    });

    return row ? BigInt(row.position) : null;
  }

  async storeCheckpoint(projectionId: string, position: bigint): Promise<void> {
    const posStr = position.toString();
    await this.dbClient
      .insert(projectionCheckpoints)
      .values({
        projection_name: projectionId,
        position: posStr,
        updated_at: new Date(),
      })
      .onConflictDoUpdate({
        target: projectionCheckpoints.projection_name,
        set: {
          position: posStr,
          updated_at: new Date(),
        },
      });
  }
}

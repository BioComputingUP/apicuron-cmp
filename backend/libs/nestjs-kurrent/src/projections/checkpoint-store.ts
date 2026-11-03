export const CheckpointStoreToken = Symbol('CheckpointStoreToken');

export abstract class ICheckpointStore {
  abstract getCheckpoint(projectionId: string): Promise<bigint | null>;
  abstract storeCheckpoint(
    projectionId: string,
    position: bigint,
  ): Promise<void>;
}

export class InMemoryCheckpointStore extends ICheckpointStore {
  private checkpoints = new Map<string, bigint>();

  getCheckpoint(projectionId: string): Promise<bigint | null> {
    return Promise.resolve(this.checkpoints.get(projectionId) ?? null);
  }

  storeCheckpoint(projectionId: string, position: bigint): Promise<void> {
    this.checkpoints.set(projectionId, position);
    return Promise.resolve();
  }
}

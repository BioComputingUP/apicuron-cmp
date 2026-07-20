import { InMemoryCheckpointStore } from './checkpoint-store';
import { Projection, PROJECTION_METADATA } from './projection.decorator';

@Projection({ name: 'test-projection', stream: '$ce-users' })
class TestProjection {
  handledEvents: any[] = [];
  async handle(event: any) {
    this.handledEvents.push(event);
  }
}

describe('Projections & CheckpointStore', () => {
  it('should attach metadata via @Projection decorator', () => {
    const meta = Reflect.getMetadata(PROJECTION_METADATA, TestProjection);
    expect(meta).toEqual({ name: 'test-projection', stream: '$ce-users' });
  });

  it('should store and retrieve checkpoints in InMemoryCheckpointStore', async () => {
    const store = new InMemoryCheckpointStore();

    expect(await store.getCheckpoint('proj-1')).toBeNull();

    await store.storeCheckpoint('proj-1', 10n);
    expect(await store.getCheckpoint('proj-1')).toBe(10n);

    await store.storeCheckpoint('proj-1', 15n);
    expect(await store.getCheckpoint('proj-1')).toBe(15n);
  });
});

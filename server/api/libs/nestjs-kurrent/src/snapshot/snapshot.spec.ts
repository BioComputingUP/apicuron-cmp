import { InMemorySnapshotStore } from './snapshot-store';

describe('Aggregate Snapshotting Strategy', () => {
  it('should save and retrieve aggregate snapshots', async () => {
    const store = new InMemorySnapshotStore();

    expect(await store.getSnapshot('user-100')).toBeNull();

    await store.saveSnapshot({
      streamId: 'user-100',
      revision: 50n,
      state: { count: 100 },
      timestamp: new Date(),
    });

    const snap = await store.getSnapshot<{ count: number }>('user-100');
    expect(snap).not.toBeNull();
    expect(snap?.revision).toBe(50n);
    expect(snap?.state).toEqual({ count: 100 });
  });
});

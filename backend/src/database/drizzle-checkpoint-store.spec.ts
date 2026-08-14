import { DrizzleCheckpointStore } from './drizzle-checkpoint-store';

describe('DrizzleCheckpointStore', () => {
  let store: DrizzleCheckpointStore;
  let mockDbClient: any;

  beforeEach(() => {
    mockDbClient = {
      query: {
        projectionCheckpoints: {
          findFirst: jest.fn(),
        },
      },
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockReturnValue({
          onConflictDoUpdate: jest.fn().mockResolvedValue({}),
        }),
      }),
    };

    store = new DrizzleCheckpointStore(mockDbClient);
  });

  it('should return null if checkpoint does not exist', async () => {
    mockDbClient.query.projectionCheckpoints.findFirst.mockResolvedValue(null);
    const pos = await store.getCheckpoint('proj-1');
    expect(pos).toBeNull();
  });

  it('should return BigInt position if checkpoint exists', async () => {
    mockDbClient.query.projectionCheckpoints.findFirst.mockResolvedValue({
      projection_name: 'proj-1',
      position: '42',
    });
    const pos = await store.getCheckpoint('proj-1');
    expect(pos).toBe(42n);
  });

  it('should store position with onConflictDoUpdate UPSERT', async () => {
    await store.storeCheckpoint('proj-1', 100n);
    expect(mockDbClient.insert).toHaveBeenCalled();
  });
});

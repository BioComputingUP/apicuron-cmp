import { KurrentStreamSubscription } from './stream-subscription';
import { ICheckpointStore } from '../projections/checkpoint-store';
import { UpcasterChain } from '../upcasting/upcaster';
import {
  IProjection,
  ProjectionOptions,
} from '../projections/projection.decorator';
import { IReactor, ReactorOptions } from '../reactors/reactor.decorator';

/** Mimics the client's streaming read: errors surface while iterating. */
function failingStream(error: Error): AsyncIterable<never> {
  return {
    [Symbol.asyncIterator]: () => ({ next: () => Promise.reject(error) }),
  };
}

describe('KurrentStreamSubscription', () => {
  let mockCheckpointStore: jest.Mocked<ICheckpointStore>;
  let mockKurrentService: any;
  let mockUpcasterChain: jest.Mocked<UpcasterChain>;

  let mockProjection: jest.Mocked<IProjection>;
  let mockReactor: jest.Mocked<IReactor>;

  beforeEach(() => {
    mockCheckpointStore = {
      getCheckpoint: jest.fn(),
      storeCheckpoint: jest.fn(),
    };

    mockKurrentService = {
      client: {
        readStream: jest.fn(),
        subscribeToStream: jest.fn(),
      },
    };

    mockUpcasterChain = {
      upcast: jest.fn().mockImplementation((event) => event),
    } as any;

    mockProjection = {
      init: jest.fn(),
      handle: jest.fn(),
    };

    mockReactor = {
      react: jest.fn(),
    };
  });

  function createSubscription(
    projectionOptions: ProjectionOptions,
    reactorOptions: ReactorOptions,
  ) {
    return new KurrentStreamSubscription(
      'test-stream',
      [{ instance: mockProjection, options: projectionOptions }],
      [{ instance: mockReactor, options: reactorOptions }],
      mockKurrentService,
      mockCheckpointStore,
      mockUpcasterChain,
      null,
      {},
    );
  }

  describe('createStreamSubscription initialization logic', () => {
    it('should call init on projections with isInitialRun: true when checkpoint is null', async () => {
      mockCheckpointStore.getCheckpoint.mockResolvedValue(null);
      mockKurrentService.client.readStream.mockImplementation(() =>
        failingStream(new Error('Stream not found')),
      );
      mockKurrentService.client.subscribeToStream.mockReturnValue(
        (async function* () {})(),
      );

      const sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );

      // We access the private method for unit testing the complex initialization logic
      await (sub as any).createStreamSubscription();

      expect(mockProjection.init).toHaveBeenCalledWith({ isInitialRun: true });
    });

    it('should call init on projections with isInitialRun: false when checkpoint exists', async () => {
      mockCheckpointStore.getCheckpoint.mockResolvedValue(10n);
      mockKurrentService.client.readStream.mockImplementation(() =>
        failingStream(new Error('Stream not found')),
      );
      mockKurrentService.client.subscribeToStream.mockReturnValue(
        (async function* () {})(),
      );

      const sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );

      await (sub as any).createStreamSubscription();

      expect(mockProjection.init).toHaveBeenCalledWith({ isInitialRun: false });
    });

    it('should fast-forward reactor checkpoint to stream end if startFrom is now or checkpoint is null', async () => {
      mockCheckpointStore.getCheckpoint.mockImplementation(async (name) => {
        if (name === 'Proj1') return 5n; // Projection has a checkpoint
        return null; // Reactor has no checkpoint
      });

      // Mock stream end revision to be 50n
      mockKurrentService.client.readStream.mockReturnValue(
        (async function* () {
          yield { event: { revision: 50n } };
        })(),
      );
      mockKurrentService.client.subscribeToStream.mockReturnValue(
        (async function* () {})(),
      );

      const sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream', startFrom: 'now' },
      );

      await (sub as any).createStreamSubscription();

      // Reactor should have its checkpoint stored at 50n
      expect(mockCheckpointStore.storeCheckpoint).toHaveBeenCalledWith(
        'React1',
        50n,
      );

      // The subscription should start from the projection's checkpoint (5n)
      // because it's the minimum, even though the reactor is at 50n.
      expect(mockKurrentService.client.subscribeToStream).toHaveBeenCalledWith(
        'test-stream',
        expect.objectContaining({ fromRevision: 5n }),
      );
    });
  });

  describe('processResolvedEvent multiplexing', () => {
    it('should route events properly and populate context', async () => {
      // Mock stream end revision to be 10n
      mockKurrentService.client.readStream.mockReturnValue(
        (async function* () {
          yield { event: { revision: 10n } };
        })(),
      );

      const sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );

      // Initialize the startup state
      mockCheckpointStore.getCheckpoint.mockResolvedValue(0n);
      await (sub as any).createStreamSubscription();

      // Simulate an event coming in at position 5 (historical)
      mockCheckpointStore.getCheckpoint.mockImplementation(async (name) => {
        if (name === 'Proj1') return 0n; // Needs event
        if (name === 'React1') return 100n; // Far ahead (e.g., started from 'now')
        return null;
      });

      // Create a dummy raw event that toRecordedEvent can parse (it just checks for event property)
      const mockResolvedEvent: any = {
        event: {
          type: 'TestEvent',
          data: new Uint8Array(),
          revision: 5n,
        },
      };

      await (sub as any).processResolvedEvent(mockResolvedEvent);

      // Projection should process it, with isReplaying: true (5 <= 10)
      expect(mockProjection.handle).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          streamName: 'test-stream',
          position: 5n,
          isReplaying: true,
        }),
      );

      // Reactor should NOT process it, because its checkpoint (100n) >= event pos (5n)
      expect(mockReactor.react).not.toHaveBeenCalled();
    });
  });

  describe('lifecycle: start, stop, delete checkpoints, restart', () => {
    it('should run init with isInitialRun: true when checkpoints are deleted and subscription is restarted', async () => {
      let checkpoints: Record<string, bigint | null> = {
        Proj1: null,
        React1: null,
      };

      mockCheckpointStore.getCheckpoint.mockImplementation(
        async (name) => checkpoints[name],
      );
      mockCheckpointStore.storeCheckpoint.mockImplementation(
        async (name, position) => {
          checkpoints[name] = position;
        },
      );

      mockKurrentService.client.readStream.mockImplementation(() =>
        failingStream(new Error('no stream')),
      );
      mockKurrentService.client.subscribeToStream.mockReturnValue(
        (async function* () {})(),
      );

      // 1. Initial Start
      let sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );
      await (sub as any).createStreamSubscription();
      expect(mockProjection.init).toHaveBeenCalledWith({ isInitialRun: true });

      // Simulate processing events
      const mockResolvedEvent: any = {
        event: { type: 'TestEvent', data: new Uint8Array(), revision: 2n },
      };
      await (sub as any).processResolvedEvent(mockResolvedEvent);

      // Stop subscription
      await sub.stop();

      // 2. Restart without deleting checkpoints
      (mockProjection.init as jest.Mock).mockClear();
      sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );
      await (sub as any).createStreamSubscription();
      expect(mockProjection.init).toHaveBeenCalledWith({ isInitialRun: false });

      await sub.stop();

      // 3. Delete checkpoints and Restart
      checkpoints = { Proj1: null, React1: null }; // Simulated deletion
      (mockProjection.init as jest.Mock).mockClear();

      sub = createSubscription(
        { name: 'Proj1', stream: 'test-stream' },
        { name: 'React1', stream: 'test-stream' },
      );
      await (sub as any).createStreamSubscription();
      expect(mockProjection.init).toHaveBeenCalledWith({ isInitialRun: true });

      await sub.stop();
    });
  });
});

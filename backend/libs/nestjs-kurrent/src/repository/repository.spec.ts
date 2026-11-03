import { EventSourcedRepository } from './event-sourced-repository';
import { ConcurrencyException } from '../errors/concurrency-exception';
import { EventSourcedAggregateRoot } from '../aggregate/event-sourced-aggregate-root';
import { Decider } from '../decider/decider';
import {
  StreamNotFoundError,
  WrongExpectedVersionError,
} from '@kurrent/kurrentdb-client';

class DummyAggregate extends EventSourcedAggregateRoot {
  value = 0;
  onIncrement(evt: any) {
    this.value += evt.data.amount;
  }
  increment(amount: number) {
    this.applyEvent({ type: 'Increment', data: { amount } });
  }
}

describe('EventSourcedRepository', () => {
  let repository: EventSourcedRepository;
  let mockKurrentService: any;

  beforeEach(() => {
    mockKurrentService = {
      client: {
        readStream: jest.fn(),
        appendToStream: jest.fn(),
      },
    };
    repository = new EventSourcedRepository(mockKurrentService);
  });

  it('should read stream and return recorded events with last revision', async () => {
    async function* asyncEvents() {
      yield {
        event: {
          id: '1',
          type: 'Increment',
          data: { amount: 5 },
          streamId: 'dummy-1',
          revision: 0n,
          created: 1000n,
        },
      };
      yield {
        event: {
          id: '2',
          type: 'Increment',
          data: { amount: 10 },
          streamId: 'dummy-1',
          revision: 1n,
          created: 2000n,
        },
      };
    }
    mockKurrentService.client.readStream.mockReturnValue(asyncEvents());

    const result = await repository.readStream('dummy-1');
    expect(result.events).toHaveLength(2);
    expect(result.revision).toBe(1n);
  });

  it('should handle StreamNotFoundError and return empty array with revision -1n', async () => {
    mockKurrentService.client.readStream.mockImplementation(() => {
      throw new StreamNotFoundError(
        'Stream not found' as unknown as ConstructorParameters<
          typeof StreamNotFoundError
        >[0],
      );
    });

    const result = await repository.readStream('nonexistent');
    expect(result.events).toEqual([]);
    expect(result.revision).toBe(-1n);
  });

  it('should load aggregate and rehydrate state', async () => {
    async function* asyncEvents() {
      yield {
        event: {
          type: 'Increment',
          data: { amount: 5 },
          streamId: 'dummy-1',
          revision: 0n,
        },
      };
    }
    mockKurrentService.client.readStream.mockReturnValue(asyncEvents());

    const agg = await repository.loadAggregate(DummyAggregate, 'dummy-1');
    expect(agg.value).toBe(5);
    expect(agg.version).toBe(0n);
  });

  it('should save aggregate and map WrongExpectedVersionError to ConcurrencyException', async () => {
    const agg = new DummyAggregate();
    agg.version = 2n;
    agg.increment(3);

    const err = Object.create(WrongExpectedVersionError.prototype);
    err.message = 'Wrong expected version';

    mockKurrentService.client.appendToStream.mockRejectedValue(err);

    await expect(repository.saveAggregate(agg, 'dummy-1')).rejects.toThrow(
      ConcurrencyException,
    );
  });

  it('should execute pure Decider workflow against stream', async () => {
    async function* asyncEvents() {}
    mockKurrentService.client.readStream.mockReturnValue(asyncEvents());
    mockKurrentService.client.appendToStream.mockResolvedValue({});

    const decider: Decider<number, { add: number }, any> = {
      initialState: () => 0,
      evolve: (s, e) => s + e.data.add,
      decide: (c) => ({ type: 'Added', data: { add: c.add } }),
    };

    const res = await repository.loadAndExecuteDecider('dec-1', decider, {
      add: 10,
    });
    expect(res.events).toEqual([{ type: 'Added', data: { add: 10 } }]);
    expect(mockKurrentService.client.appendToStream).toHaveBeenCalled();
  });
});

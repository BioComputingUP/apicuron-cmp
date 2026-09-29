import { KurrentSubscriptionManager } from './subscription.manager';
import { Projection } from '../projections/projection.decorator';
import { Reactor } from '../reactors/reactor.decorator';
import { InMemoryCheckpointStore } from '../projections/checkpoint-store';

@Projection({ name: 'my-proj', stream: '$ce-test' })
class SampleProjection {
  handled: any[] = [];
  async handle(event: any) {
    this.handled.push(event);
  }
}

@Reactor({ name: 'my-reactor', stream: '$ce-test' })
class SampleReactor {
  reacted: any[] = [];
  async react(event: any) {
    this.reacted.push(event);
  }
}

describe('KurrentSubscriptionManager', () => {
  let manager: KurrentSubscriptionManager;
  let mockModulesContainer: any;
  let mockKurrentService: any;
  let sampleProjInstance: SampleProjection;
  let sampleReactorInstance: SampleReactor;

  beforeEach(() => {
    sampleProjInstance = new SampleProjection();
    sampleReactorInstance = new SampleReactor();

    mockModulesContainer = new Map();
    const mockModule = {
      providers: new Map([
        ['SampleProjection', { instance: sampleProjInstance }],
        ['SampleReactor', { instance: sampleReactorInstance }],
      ]),
    };
    mockModulesContainer.set('TestModule', mockModule);

    mockKurrentService = {
      client: {
        subscribeToStream: jest.fn().mockImplementation(async function* () {
          yield {
            event: {
              id: 'e1',
              type: 'TestEvt',
              data: { msg: 'hello' },
              streamId: 'test-1',
              revision: 0n,
              created: 1000n,
            },
            commitPosition: 10n,
          };
        }),
      },
    };

    manager = new KurrentSubscriptionManager(
      mockModulesContainer,
      mockKurrentService,
      new InMemoryCheckpointStore(),
    );
  });

  it('should discover projections and reactors and subscribe to streams', async () => {
    await manager.onModuleInit();

    // Wait for async stream creation and async iteration
    await new Promise((r) => setTimeout(r, 100));

    expect(mockKurrentService.client.subscribeToStream).toHaveBeenCalledWith(
      '$ce-test',
      expect.anything(),
    );

    expect(sampleProjInstance.handled).toHaveLength(1);
    expect(sampleProjInstance.handled[0].type).toBe('TestEvt');
    expect(sampleReactorInstance.reacted).toHaveLength(1);

    await manager.onModuleDestroy();
  });

  it('should skip discovery and subscriptions when enabled is false', async () => {
    const disabledManager = new KurrentSubscriptionManager(
      mockModulesContainer,
      mockKurrentService,
      new InMemoryCheckpointStore(),
      undefined,
      null,
      { enabled: false },
    );

    disabledManager.onModuleInit();

    await new Promise((r) => setTimeout(r, 50));

    expect(mockKurrentService.client.subscribeToStream).not.toHaveBeenCalled();
    expect(sampleProjInstance.handled).toHaveLength(0);
    expect(sampleReactorInstance.reacted).toHaveLength(0);

    await disabledManager.onModuleDestroy();
  });

  it('should allow manually starting subscriptions via start() when disabled initially', async () => {
    const disabledManager = new KurrentSubscriptionManager(
      mockModulesContainer,
      mockKurrentService,
      new InMemoryCheckpointStore(),
      undefined,
      null,
      { enabled: false },
    );

    disabledManager.onModuleInit();
    expect(mockKurrentService.client.subscribeToStream).not.toHaveBeenCalled();

    disabledManager.start();

    await new Promise((r) => setTimeout(r, 100));

    expect(mockKurrentService.client.subscribeToStream).toHaveBeenCalledWith(
      '$ce-test',
      expect.anything(),
    );
    expect(sampleProjInstance.handled).toHaveLength(1);

    await disabledManager.onModuleDestroy();
  });
});

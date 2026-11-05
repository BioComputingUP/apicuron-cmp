import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import {
  PROJECTION_METADATA,
  ProjectionOptions,
  IProjection,
} from '../projections/projection.decorator';
import {
  REACTOR_METADATA,
  ReactorOptions,
  IReactor,
} from '../reactors/reactor.decorator';
import {
  ICheckpointStore,
  InMemoryCheckpointStore,
  CheckpointStoreToken,
} from '../projections/checkpoint-store';
import { UpcasterChain, UpcasterChainToken } from '../upcasting/upcaster';
import {
  DeadLetterHandlerToken,
  SubscriptionManagerOptionsToken,
} from './subscription.options';
import type {
  DeadLetterHandler,
  SubscriptionManagerOptions,
} from './subscription.options';
import { KurrentStreamSubscription } from './stream-subscription';

@Injectable()
export class KurrentSubscriptionManager
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(KurrentSubscriptionManager.name);
  private readonly projections = new Map<
    string,
    { instance: IProjection; options: ProjectionOptions }[]
  >();
  private readonly reactors = new Map<
    string,
    { instance: IReactor; options: ReactorOptions }[]
  >();
  private readonly activeSubscriptions: KurrentStreamSubscription[] = [];

  constructor(
    private readonly modulesContainer: ModulesContainer,
    private readonly kurrentService: NestjsKurrentService,
    @Optional()
    @Inject(CheckpointStoreToken)
    private readonly checkpointStore: ICheckpointStore = new InMemoryCheckpointStore(),
    @Optional()
    @Inject(UpcasterChainToken)
    private readonly upcasterChain: UpcasterChain = new UpcasterChain(),
    @Optional()
    @Inject(DeadLetterHandlerToken)
    private readonly deadLetterHandler: DeadLetterHandler | null = null,
    @Optional()
    @Inject(SubscriptionManagerOptionsToken)
    private readonly options: SubscriptionManagerOptions = {},
  ) {}

  onModuleInit(): void {
    if (this.options.enabled === false) {
      this.logger.log(
        'Kurrent subscriptions are disabled; skipping projection and reactor startup.',
      );
      return;
    }
    this.start();
  }

  /**
   * Starts handler discovery and stream subscriptions if not already started.
   */
  start(): void {
    if (this.activeSubscriptions.length > 0) {
      return;
    }
    this.discoverHandlers();
    this.startSubscriptions();
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.activeSubscriptions.map((sub) => sub.stop()));
    this.activeSubscriptions.length = 0;
  }

  /**
   * Scans NestJS modules container for providers decorated with @Projection or @Reactor
   */
  private discoverHandlers(): void {
    this.projections.clear();
    this.reactors.clear();
    const modules = [...this.modulesContainer.values()];

    for (const nestModule of modules) {
      for (const wrapper of nestModule.providers.values()) {
        if (!wrapper.instance || typeof wrapper.instance !== 'object') {
          continue;
        }

        const ctor = wrapper.instance.constructor;

        // Check for Projection
        const projectionOptions = Reflect.getMetadata(
          PROJECTION_METADATA,
          ctor,
        ) as ProjectionOptions | undefined;
        if (projectionOptions) {
          const list = this.projections.get(projectionOptions.stream) ?? [];
          list.push({
            instance: wrapper.instance as IProjection,
            options: projectionOptions,
          });
          this.projections.set(projectionOptions.stream, list);
          this.logger.log(
            `Discovered Projection '${projectionOptions.name}' on stream '${projectionOptions.stream}'`,
          );
        }

        // Check for Reactor
        const reactorOptions = Reflect.getMetadata(REACTOR_METADATA, ctor) as
          | ReactorOptions
          | undefined;
        if (reactorOptions) {
          const list = this.reactors.get(reactorOptions.stream) ?? [];
          list.push({
            instance: wrapper.instance as IReactor,
            options: reactorOptions,
          });
          this.reactors.set(reactorOptions.stream, list);
          this.logger.log(
            `Discovered Reactor '${reactorOptions.name}' on stream '${reactorOptions.stream}'`,
          );
        }
      }
    }
  }

  /**
   * Subscribes to KurrentDB streams for all discovered projections & reactors
   */
  private startSubscriptions(): void {
    const streams = new Set([
      ...this.projections.keys(),
      ...this.reactors.keys(),
    ]);

    for (const streamName of streams) {
      const subscription = new KurrentStreamSubscription(
        streamName,
        this.projections.get(streamName) ?? [],
        this.reactors.get(streamName) ?? [],
        this.kurrentService,
        this.checkpointStore,
        this.upcasterChain,
        this.deadLetterHandler,
        this.options,
      );

      subscription.start();
      this.activeSubscriptions.push(subscription);
    }
  }
}

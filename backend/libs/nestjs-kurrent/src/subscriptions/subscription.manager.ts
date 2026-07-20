import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import {
  START,
  ResolvedEvent,
  JSONEventType,
  BinaryEventType,
} from '@kurrent/kurrentdb-client';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import { PROJECTION_METADATA, ProjectionOptions, IProjection } from '../projections/projection.decorator';
import { REACTOR_METADATA, ReactorOptions, IReactor } from '../reactors/reactor.decorator';
import { ICheckpointStore, InMemoryCheckpointStore } from '../projections/checkpoint-store';
import { toRecordedEvent } from '../events/domain-event';
import { Subject, takeUntil, from, concatMap } from 'rxjs';

export const CheckpointStoreToken = Symbol('CheckpointStoreToken');

@Injectable()
export class KurrentSubscriptionManager implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KurrentSubscriptionManager.name);
  private readonly destroy$ = new Subject<void>();
  private readonly projections = new Map<string, { instance: IProjection; options: ProjectionOptions }[]>();
  private readonly reactors = new Map<string, { instance: IReactor; options: ReactorOptions }[]>();

  constructor(
    private readonly modulesContainer: ModulesContainer,
    private readonly kurrentService: NestjsKurrentService,
    @Optional()
    @Inject(CheckpointStoreToken)
    private readonly checkpointStore: ICheckpointStore = new InMemoryCheckpointStore(),
  ) {}

  async onModuleInit(): Promise<void> {
    this.discoverHandlers();
    this.startSubscriptions();
  }

  onModuleDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Scans NestJS modules container for providers decorated with @Projection or @Reactor
   */
  private discoverHandlers(): void {
    const modules = [...this.modulesContainer.values()];

    for (const nestModule of modules) {
      for (const wrapper of nestModule.providers.values()) {
        if (!wrapper.instance || typeof wrapper.instance !== 'object') {
          continue;
        }

        const ctor = (wrapper.instance as object).constructor;

        // Check for Projection
        const projectionOptions = Reflect.getMetadata(
          PROJECTION_METADATA,
          ctor,
        ) as ProjectionOptions | undefined;
        if (projectionOptions) {
          const list = this.projections.get(projectionOptions.stream) ?? [];
          list.push({ instance: wrapper.instance as IProjection, options: projectionOptions });
          this.projections.set(projectionOptions.stream, list);
          this.logger.log(`Discovered Projection '${projectionOptions.name}' on stream '${projectionOptions.stream}'`);
        }

        // Check for Reactor
        const reactorOptions = Reflect.getMetadata(
          REACTOR_METADATA,
          ctor,
        ) as ReactorOptions | undefined;
        if (reactorOptions) {
          const list = this.reactors.get(reactorOptions.stream) ?? [];
          list.push({ instance: wrapper.instance as IReactor, options: reactorOptions });
          this.reactors.set(reactorOptions.stream, list);
          this.logger.log(`Discovered Reactor '${reactorOptions.name}' on stream '${reactorOptions.stream}'`);
        }
      }
    }
  }

  /**
   * Subscribes to KurrentDB streams for all discovered projections & reactors
   */
  private startSubscriptions(): void {
    const streams = new Set([...this.projections.keys(), ...this.reactors.keys()]);

    for (const streamName of streams) {
      this.subscribeToStream(streamName);
    }
  }

  private subscribeToStream(streamName: string): void {
    try {
      const subscription = this.kurrentService.client.subscribeToStream(streamName, {
        fromRevision: START,
        resolveLinkTos: true,
      });

      this.logger.log(`Established catch-up subscription for stream '${streamName}'`);

      from(subscription)
        .pipe(
          concatMap(async (resolved: ResolvedEvent<JSONEventType | BinaryEventType>) => {
            await this.processResolvedEvent(streamName, resolved as ResolvedEvent<JSONEventType>);
          }),
          takeUntil(this.destroy$),
        )
        .subscribe({
          error: (err) => {
            this.logger.error(`Error in subscription to stream '${streamName}':`, err);
          },
        });
    } catch (err) {
      this.logger.error(`Failed to subscribe to stream '${streamName}':`, err);
    }
  }

  private async processResolvedEvent(
    streamName: string,
    resolved: ResolvedEvent<JSONEventType>,
  ): Promise<void> {
    const recorded = toRecordedEvent(resolved);
    if (!recorded) {
      return;
    }

    // Process Projections
    const streamProjections = this.projections.get(streamName) ?? [];
    for (const { instance, options } of streamProjections) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(options.name);
      if (lastCheckpoint !== null && recorded.revision <= lastCheckpoint) {
        continue; // Skip already processed event
      }

      try {
        await instance.handle(recorded);
        await this.checkpointStore.storeCheckpoint(options.name, recorded.revision);
      } catch (err) {
        this.logger.error(`Projection '${options.name}' failed to process event revision ${recorded.revision}:`, err);
      }
    }

    // Process Reactors
    const streamReactors = this.reactors.get(streamName) ?? [];
    for (const { instance, options } of streamReactors) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(options.name);
      if (lastCheckpoint !== null && recorded.revision <= lastCheckpoint) {
        continue; // Skip already processed event
      }

      try {
        await instance.react(recorded);
        await this.checkpointStore.storeCheckpoint(options.name, recorded.revision);
      } catch (err) {
        this.logger.error(`Reactor '${options.name}' failed to react to event revision ${recorded.revision}:`, err);
      }
    }
  }
}

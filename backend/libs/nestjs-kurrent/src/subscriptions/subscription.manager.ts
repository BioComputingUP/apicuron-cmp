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
} from '../projections/checkpoint-store';
import { RecordedEvent, toRecordedEvent } from '../events/domain-event';
import { UpcasterChain } from '../upcasting/upcaster';
import { Subject, takeUntil, from, concatMap, defer, retry } from 'rxjs';

export const CheckpointStoreToken = Symbol('CheckpointStoreToken');
export const UpcasterChainToken = Symbol('UpcasterChainToken');
export const DeadLetterHandlerToken = Symbol('DeadLetterHandlerToken');
export const SubscriptionManagerOptionsToken = Symbol('SubscriptionManagerOptionsToken');

export interface SubscriptionManagerOptions {
  checkpointBatchSize?: number;
}

export interface DeadLetterHandler {
  onDeadLetter(
    event: RecordedEvent,
    error: Error,
    handlerName: string,
  ): Promise<void>;
}

@Injectable()
export class KurrentSubscriptionManager
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(KurrentSubscriptionManager.name);
  private readonly destroy$ = new Subject<void>();
  private readonly projections = new Map<
    string,
    { instance: IProjection; options: ProjectionOptions }[]
  >();
  private readonly reactors = new Map<
    string,
    { instance: IReactor; options: ReactorOptions }[]
  >();
  private readonly pendingCheckpoints = new Map<
    string,
    { position: bigint; count: number }
  >();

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
    this.discoverHandlers();
    this.startSubscriptions();
  }

  async onModuleDestroy(): Promise<void> {
    this.destroy$.next();
    this.destroy$.complete();
    await this.flushAllCheckpoints();
  }

  private async flushAllCheckpoints(): Promise<void> {
    for (const [handlerName, pending] of this.pendingCheckpoints.entries()) {
      await this.checkpointStore.storeCheckpoint(handlerName, pending.position);
    }
    this.pendingCheckpoints.clear();
  }

  private async commitCheckpoint(
    handlerName: string,
    position: bigint,
  ): Promise<void> {
    const batchSize = this.options?.checkpointBatchSize ?? 1;
    const pending = this.pendingCheckpoints.get(handlerName) ?? {
      position,
      count: 0,
    };
    pending.position = position;
    pending.count += 1;

    if (pending.count >= batchSize) {
      await this.checkpointStore.storeCheckpoint(handlerName, position);
      this.pendingCheckpoints.delete(handlerName);
    } else {
      this.pendingCheckpoints.set(handlerName, pending);
    }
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
      this.subscribeToStream(streamName);
    }
  }

  private subscribeToStream(streamName: string): void {
    defer(() => from(this.createStreamSubscription(streamName)))
      .pipe(
        concatMap((subscription) =>
          from(subscription).pipe(
            concatMap(
              async (
                resolved: ResolvedEvent<JSONEventType | BinaryEventType>,
              ) => {
                await this.processResolvedEvent(
                  streamName,
                  resolved as ResolvedEvent<JSONEventType>,
                );
              },
            ),
          ),
        ),
        retry({ delay: 3000 }),
        takeUntil(this.destroy$),
      )
      .subscribe({
        error: (err) => {
          this.logger.error(
            `Fatal error in subscription to stream '${streamName}':`,
            err,
          );
        },
      });
  }

  private async createStreamSubscription(streamName: string) {
    const streamProjections = this.projections.get(streamName) ?? [];
    const streamReactors = this.reactors.get(streamName) ?? [];

    let minRevision: bigint | undefined = undefined;

    for (const { options } of [...streamProjections, ...streamReactors]) {
      const checkpoint = await this.checkpointStore.getCheckpoint(options.name);
      if (checkpoint !== null) {
        if (minRevision === undefined || checkpoint < minRevision) {
          minRevision = checkpoint;
        }
      } else {
        minRevision = undefined;
        break;
      }
    }

    const fromRevision = minRevision !== undefined ? minRevision : START;

    this.logger.log(
      `Establishing catch-up subscription for stream '${streamName}' from revision ${fromRevision}`,
    );

    return this.kurrentService.client.subscribeToStream(streamName, {
      fromRevision,
      resolveLinkTos: true,
    });
  }

  private async processResolvedEvent(
    streamName: string,
    resolved: ResolvedEvent<JSONEventType>,
  ): Promise<void> {
    const rawRecorded = toRecordedEvent(resolved);
    if (!rawRecorded) {
      return;
    }

    // Apply upcasters
    const recorded = this.upcasterChain.upcast(rawRecorded);
    const checkpointPosition = recorded.position ?? recorded.revision;

    // Process Projections
    const streamProjections = this.projections.get(streamName) ?? [];
    for (const { instance, options } of streamProjections) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(
        options.name,
      );
      if (lastCheckpoint !== null && checkpointPosition <= lastCheckpoint) {
        continue; // Skip already processed event
      }

      try {
        await instance.handle(recorded);
        await this.commitCheckpoint(options.name, checkpointPosition);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        const strategy = options.errorStrategy ?? 'retry';
        this.logger.error(
          `Projection '${options.name}' failed to process event position ${checkpointPosition} (Strategy: ${strategy}):`,
          error,
        );

        if (strategy === 'dead-letter') {
          if (this.deadLetterHandler) {
            await this.deadLetterHandler.onDeadLetter(
              recorded,
              error,
              options.name,
            );
          }
          await this.commitCheckpoint(options.name, checkpointPosition);
        } else if (strategy === 'skip') {
          await this.commitCheckpoint(options.name, checkpointPosition);
        } else {
          throw error;
        }
      }
    }

    // Process Reactors
    const streamReactors = this.reactors.get(streamName) ?? [];
    for (const { instance, options } of streamReactors) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(
        options.name,
      );
      if (lastCheckpoint !== null && checkpointPosition <= lastCheckpoint) {
        continue; // Skip already processed event
      }

      try {
        await instance.react(recorded);
        await this.commitCheckpoint(options.name, checkpointPosition);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        const strategy = options.errorStrategy ?? 'retry';
        this.logger.error(
          `Reactor '${options.name}' failed to react to event position ${checkpointPosition} (Strategy: ${strategy}):`,
          error,
        );

        if (strategy === 'dead-letter') {
          if (this.deadLetterHandler) {
            await this.deadLetterHandler.onDeadLetter(
              recorded,
              error,
              options.name,
            );
          }
          await this.commitCheckpoint(options.name, checkpointPosition);
        } else if (strategy === 'skip') {
          await this.commitCheckpoint(options.name, checkpointPosition);
        } else {
          throw error;
        }
      }
    }
  }
}

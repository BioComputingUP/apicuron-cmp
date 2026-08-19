import { Logger } from '@nestjs/common';
import {
  START,
  ResolvedEvent,
  JSONEventType,
  BinaryEventType,
  EventType,
} from '@kurrent/kurrentdb-client';
import { Subject, takeUntil, from, concatMap, defer, retry, tap } from 'rxjs';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import { ICheckpointStore } from '../projections/checkpoint-store';
import { UpcasterChain } from '../upcasting/upcaster';
import { toRecordedEvent, RecordedEvent } from '../events/domain-event';
import {
  IProjection,
  ProjectionOptions,
} from '../projections/projection.decorator';
import { IReactor, ReactorOptions } from '../reactors/reactor.decorator';
import type {
  DeadLetterHandler,
  SubscriptionManagerOptions,
} from './subscription.options';

export class KurrentStreamSubscription {
  private readonly logger: Logger;
  private readonly destroy$ = new Subject<void>();
  private readonly pendingCheckpoints = new Map<
    string,
    { position: bigint; count: number }
  >();

  constructor(
    private readonly streamName: string,
    private readonly projections: {
      instance: IProjection;
      options: ProjectionOptions;
    }[],
    private readonly reactors: {
      instance: IReactor;
      options: ReactorOptions;
    }[],
    private readonly kurrentService: NestjsKurrentService,
    private readonly checkpointStore: ICheckpointStore,
    private readonly upcasterChain: UpcasterChain,
    private readonly deadLetterHandler: DeadLetterHandler | null,
    private readonly options: SubscriptionManagerOptions,
  ) {
    this.logger = new Logger(`StreamSubscription[${this.streamName}]`);
  }

  public start(): void {
    defer(() => from(this.createStreamSubscription()))
      .pipe(
        concatMap((subscription) =>
          from(subscription).pipe(
            concatMap(
              async (
                resolved: ResolvedEvent<JSONEventType | BinaryEventType>,
              ) => {
                await this.processResolvedEvent(
                  resolved as ResolvedEvent<JSONEventType>,
                );
              },
            ),
          ),
        ),
        tap({ error: (err) => this.logger.error('SUBSCRIPTION ERROR', err) }),
        retry({ delay: 3000 }),
        takeUntil(this.destroy$),
      )
      .subscribe({
        error: (err) => {
          this.logger.error(
            `Fatal error in subscription to stream '${this.streamName}':`,
            err,
          );
        },
      });
  }

  public async stop(): Promise<void> {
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

  private streamEndRevisionAtStartup: bigint = -1n;

  private async fetchStreamEndRevision(): Promise<bigint> {
    try {
      const lastEvents = await this.kurrentService.client.readStream(
        this.streamName,
        {
          direction: 'backwards',
          maxCount: 1,
          fromRevision: 'end',
        },
      );

      const lastEvent: ResolvedEvent<EventType>[] = [];
      for await (const event of lastEvents) {
        lastEvent.push(event);
      }
      return lastEvent.length > 0 ? (lastEvent[0].event?.revision ?? -1n) : -1n;
    } catch (e) {
      return -1n;
    }
  }

  private async initializeProjections(): Promise<bigint | typeof START> {
    let minRevision: bigint | typeof START = START;
    let requiresStart = false;

    for (const { options, instance } of this.projections) {
      try {
        const checkpoint = await this.checkpointStore.getCheckpoint(
          options.name,
        );

        if (typeof instance.init === 'function') {
          await instance.init({ isInitialRun: checkpoint === null });
        }

        if (checkpoint === null) {
          requiresStart = true;
          continue;
        }

        if (minRevision === START || checkpoint < minRevision) {
          minRevision = checkpoint;
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.logger.error(
          `Failed to initialize projection '${options.name}':`,
          error,
        );
        throw error;
      }
    }

    return requiresStart ? START : minRevision;
  }

  private async initializeReactors(): Promise<bigint | typeof START> {
    let minRevision: bigint | typeof START = START;
    let requiresStart = false;

    for (const { options } of this.reactors) {
      try {
        let checkpoint = await this.checkpointStore.getCheckpoint(options.name);
        const shouldStartFromNow =
          options.startFrom === 'now' || checkpoint === null;

        if (shouldStartFromNow) {
          checkpoint = this.streamEndRevisionAtStartup;
          await this.checkpointStore.storeCheckpoint(options.name, checkpoint);
        }

        if (checkpoint === null) {
          requiresStart = true;
          continue;
        }

        if (minRevision === START || checkpoint < minRevision) {
          minRevision = checkpoint;
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.logger.error(
          `Failed to initialize reactor '${options.name}':`,
          error,
        );
        throw error;
      }
    }

    return requiresStart ? START : minRevision;
  }

  private async createStreamSubscription() {
    this.streamEndRevisionAtStartup = await this.fetchStreamEndRevision();

    const [projMinRevision, reactMinRevision] = await Promise.all([
      this.initializeProjections(),
      this.initializeReactors(),
    ]);

    let fromRevision: bigint | typeof START = START;

    if (projMinRevision === START || reactMinRevision === START) {
      fromRevision = START;
    } else {
      fromRevision =
        projMinRevision < reactMinRevision ? projMinRevision : reactMinRevision;
    }

    this.logger.log(
      `Establishing multiplexed subscription for stream '${this.streamName}' from revision ${fromRevision}`,
    );

    return this.kurrentService.client.subscribeToStream(this.streamName, {
      fromRevision,
      resolveLinkTos: true,
    });
  }

  private async processResolvedEvent(
    resolved: ResolvedEvent<JSONEventType>,
  ): Promise<void> {
    const rawRecorded = toRecordedEvent(resolved);
    if (!rawRecorded) {
      return;
    }

    const recorded = this.upcasterChain.upcast(rawRecorded);
    const checkpointPosition = recorded.position ?? recorded.revision;
    const isReplaying = checkpointPosition <= this.streamEndRevisionAtStartup;

    await Promise.all([
      this.processProjections(recorded, checkpointPosition, isReplaying),
      this.processReactors(recorded, checkpointPosition, isReplaying),
    ]);
  }

  private async processProjections(
    recorded: RecordedEvent,
    checkpointPosition: bigint,
    isReplaying: boolean,
  ): Promise<void> {
    for (const { instance, options } of this.projections) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(
        options.name,
      );
      if (lastCheckpoint !== null && checkpointPosition <= lastCheckpoint) {
        continue;
      }

      try {
        await instance.handle(recorded, {
          streamName: this.streamName,
          position: checkpointPosition,
          isReplaying,
        });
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
  }

  private async processReactors(
    recorded: RecordedEvent,
    checkpointPosition: bigint,
    isReplaying: boolean,
  ): Promise<void> {
    for (const { instance, options } of this.reactors) {
      const lastCheckpoint = await this.checkpointStore.getCheckpoint(
        options.name,
      );
      if (lastCheckpoint !== null && checkpointPosition <= lastCheckpoint) {
        continue;
      }

      try {
        await instance.react(recorded, {
          streamName: this.streamName,
          position: checkpointPosition,
          isReplaying,
        });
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

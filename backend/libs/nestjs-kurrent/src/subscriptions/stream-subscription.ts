import { Logger } from '@nestjs/common';
import {
  START,
  ResolvedEvent,
  JSONEventType,
  BinaryEventType,
} from '@kurrent/kurrentdb-client';
import { Subject, takeUntil, from, concatMap, defer, retry } from 'rxjs';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import { ICheckpointStore } from '../projections/checkpoint-store';
import { UpcasterChain } from '../upcasting/upcaster';
import { toRecordedEvent } from '../events/domain-event';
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

  private async createStreamSubscription() {
    let minRevision: bigint | typeof START = START;
    let requiresStart = false;

    for (const { options } of [...this.projections, ...this.reactors]) {
      const checkpoint = await this.checkpointStore.getCheckpoint(options.name);

      if (checkpoint === null) {
        requiresStart = true;
        continue;
      }

      if (minRevision === START || checkpoint < minRevision) {
        minRevision = checkpoint;
      }
    }

    if (requiresStart) {
      minRevision = START;
    }

    const fromRevision = minRevision;

    this.logger.log(
      `Establishing catch-up subscription for stream '${this.streamName}' from revision ${fromRevision}`,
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

    // Apply upcasters
    const recorded = this.upcasterChain.upcast(rawRecorded);
    const checkpointPosition = recorded.position ?? recorded.revision;

    // Process Projections
    for (const { instance, options } of this.projections) {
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
    for (const { instance, options } of this.reactors) {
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

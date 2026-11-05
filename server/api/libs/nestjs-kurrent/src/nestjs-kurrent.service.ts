import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { KurrentDBClientToken } from './nestjs-kurrent.providers';
import { KurrentDBClient } from '@kurrent/kurrentdb-client';

@Injectable()
export class NestjsKurrentService implements OnApplicationShutdown {
  constructor(
    @Inject(KurrentDBClientToken)
    private readonly kurrentDBClient: KurrentDBClient,
  ) {}

  get client() {
    return this.kurrentDBClient;
  }

  /**
   * Closes the gRPC channel after subscriptions were stopped (onModuleDestroy),
   * so the process can exit cleanly.
   */
  async onApplicationShutdown(): Promise<void> {
    await this.kurrentDBClient.dispose();
  }
}

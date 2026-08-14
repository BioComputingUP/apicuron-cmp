import { DynamicModule, Module } from '@nestjs/common';
import { NestjsKurrentService as KurrentService } from './nestjs-kurrent.service';
import {
  ConfigurableModuleClass,
  KurrentDBClientProvider,
  NestjsKurrentModuleOptions,
} from './nestjs-kurrent.providers';
import { EventSourcedRepository } from './repository/event-sourced-repository';
import { KurrentSubscriptionManager } from './subscriptions/subscription.manager';

@Module({
  providers: [
    KurrentDBClientProvider,
    KurrentService,
    EventSourcedRepository,
    KurrentSubscriptionManager,
  ],
  exports: [KurrentService, EventSourcedRepository, KurrentSubscriptionManager],
})
export class KurrentModule extends ConfigurableModuleClass {
  static forRoot(options: NestjsKurrentModuleOptions): DynamicModule {
    return {
      ...super.forRoot(options),
      global: true,
    };
  }
}

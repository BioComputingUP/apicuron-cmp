import { DynamicModule, Module } from '@nestjs/common';
import { NestjsKurrentService as KurrentService } from './nestjs-kurrent.service';
import {
  ConfigurableModuleClass,
  KurrentDBClientProvider,
  NestjsKurrentModuleOptions,
  SubscriptionManagerOptionsProvider,
} from './nestjs-kurrent.providers';
import { EventSourcedRepository } from './repository/event-sourced-repository';
import { KurrentSubscriptionManager } from './subscriptions/subscription.manager';
import { SubscriptionManagerOptionsToken } from './subscriptions/subscription.options';

@Module({
  providers: [
    KurrentDBClientProvider,
    SubscriptionManagerOptionsProvider,
    KurrentService,
    EventSourcedRepository,
    KurrentSubscriptionManager,
  ],
  exports: [
    KurrentService,
    EventSourcedRepository,
    KurrentSubscriptionManager,
    SubscriptionManagerOptionsToken,
  ],
})
export class KurrentModule extends ConfigurableModuleClass {
  static forRoot(options: NestjsKurrentModuleOptions): DynamicModule {
    return {
      ...super.forRoot(options),
      global: true,
    };
  }
}

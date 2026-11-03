import { KurrentDBClient } from '@kurrent/kurrentdb-client';
import { ConfigurableModuleBuilder, FactoryProvider } from '@nestjs/common';
import {
  SubscriptionManagerOptionsToken,
  type SubscriptionManagerOptions,
} from './subscriptions/subscription.options';

export type NestjsKurrentModuleOptions = {
  connectionString: string;
  enableSubscriptions?: boolean;
  subscriptionOptions?: SubscriptionManagerOptions;
};
export const {
  ConfigurableModuleClass,
  MODULE_OPTIONS_TOKEN,
  ASYNC_OPTIONS_TYPE,
} = new ConfigurableModuleBuilder<NestjsKurrentModuleOptions>()
  .setClassMethodName('forRoot')
  .setFactoryMethodName('forRootAsync')
  .build();

export const KurrentDBClientToken = Symbol('KurrentDBClientToken');
export const KurrentDBClientProvider: FactoryProvider<KurrentDBClient> = {
  provide: KurrentDBClientToken,
  inject: [MODULE_OPTIONS_TOKEN],
  useFactory: (options: NestjsKurrentModuleOptions) => {
    return KurrentDBClient.connectionString(options.connectionString);
  },
};

export const SubscriptionManagerOptionsProvider: FactoryProvider<SubscriptionManagerOptions> =
  {
    provide: SubscriptionManagerOptionsToken,
    inject: [MODULE_OPTIONS_TOKEN],
    useFactory: (options: NestjsKurrentModuleOptions) => {
      const isExplicitlyDisabled = options.enableSubscriptions === false;
      const isEnvDisabled =
        process.env.KURRENT_ENABLE_SUBSCRIPTIONS === 'false' ||
        process.env.ENABLE_SUBSCRIPTIONS === 'false';

      return {
        ...options.subscriptionOptions,
        enabled:
          options.enableSubscriptions !== undefined
            ? !isExplicitlyDisabled
            : !isEnvDisabled,
      };
    },
  };

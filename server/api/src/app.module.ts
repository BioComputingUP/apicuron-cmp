import { KurrentModule } from '@biocomputingup/nestjs-kurrent';
import { DynamicModule, Module, Provider } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ClauseManagerModule } from './clause-manager/clause-manager.module';
import { ConsentManagerModule } from './consent-manager/consent-manager.module';
import { DatabaseModule } from './database/database.module';
import { OrcidModule } from './orcid/orcid.module';
import { DEFAULT_DB_FILE_PATH, DEFAULT_KURRENTDB_CONNECTION_STRING } from './config/app-config';
import { KurrentPersistenceModule } from './kurrent/kurrent-persistence.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { WidgetModule } from './widget/widget.module';
import { VersionModule } from './version/version.module';
import { DBConfigType } from './database/database.providers';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    CqrsModule.forRoot(),
    OrcidModule,
    KurrentModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connectionString:
          config.get<string>('KURRENTDB_CONNECTION_STRING') || DEFAULT_KURRENTDB_CONNECTION_STRING,
      }),
    }),
    KurrentPersistenceModule,
    ConsentManagerModule,
    ClauseManagerModule,
    AdminAuthModule,
    WebhooksModule,
    WidgetModule,
    VersionModule,
    DatabaseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): DBConfigType => ({
        filePath: config.get<string>('DB_FILE_PATH') || DEFAULT_DB_FILE_PATH,
        migrationConfig: { migrationsFolder: 'drizzle' },
      }),
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
  exports: [AdminAuthModule],
})
export class AppModule {
  static withProviders(providers: Provider[]): DynamicModule {
    return {
      module: AppModule,
      providers,
    };
  }
}

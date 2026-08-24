import { KurrentModule } from '@biocomputingup/nestjs-kurrent';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConsentManagerModule } from './consent-manager/consent-manager.module';
import { OrcidModule } from './orcid/orcid.module';
import { ClauseManagerModule } from './clause-manager/clause-manager.module';
import { DatabaseModule } from './database/database.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
    }),
    AuthModule,
    CqrsModule.forRoot(),
    OrcidModule,
    KurrentModule.forRoot({
      connectionString:
        'kurrentdb://kurrentdb:2113?tls=false&gossipTimeout=10&defaultDeadline=10000&keepAliveInterval=15000&keepAliveTimeout=15',
    }),
    ConsentManagerModule,
    ClauseManagerModule,
    AdminAuthModule,
    DatabaseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: 'file:' + config.getOrThrow<string>('DB_FILE_PATH'),
          // encryptionKey: 'mysecretkey',
        },
        migrationConfig: { migrationsFolder: 'drizzle' },
      }),
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

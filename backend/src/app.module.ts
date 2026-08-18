import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { KurrentModule } from '@biocomputingup/nestjs-kurrent';
import { ConsentManagerModule } from './consent-manager/consent-manager.module';
import { PermissionManagerModule } from './permission-manager/permission-manager.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { OrcidModule } from './orcid/orcid.module';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrcidUser } from './core/entities/orcid-user.entity';
import { AdminUser } from './core/entities/admin-user.entity';
import { Clause } from './core/entities/clause.entity';
import { ConsentDecision } from './core/entities/clause-to-orcid-user.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
    }),
    CqrsModule.forRoot(),
    OrcidModule,
    KurrentModule.forRoot({
      connectionString:
        'kurrentdb://kurrentdb:2113?tls=false&gossipTimeout=10&defaultDeadline=10000&keepAliveInterval=15000&keepAliveTimeout=15',
    }),
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: './data.sqlite',
      entities: [
        OrcidUser,
        AdminUser,
        Clause,
        ConsentDecision
      ],
      autoLoadEntities: true,
    }),
    ConsentManagerModule,
    PermissionManagerModule,
    // DatabaseModule.forRootAsync({
    //   inject: [ConfigService],
    //   useFactory: (config: ConfigService) => ({
    //     connection: {
    //       url: 'file:' + config.getOrThrow<string>('DB_FILE_PATH'),
    //       // encryptionKey: 'mysecretkey',
    //     },
    //     migrationConfig: { migrationsFolder: 'drizzle' },
    //   }),
    // }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

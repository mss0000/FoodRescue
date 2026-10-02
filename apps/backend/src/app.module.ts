import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { configuration } from './config/configuration';
import { validateEnv } from './config/env.validation';

import { PrismaModule } from './database/prisma.module';
import { RedisModule } from './redis/redis.module';

import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { DonorsModule } from './modules/donors/donors.module';
import { DonationsModule } from './modules/donations/donations.module';

import { NgoModule } from './modules/ngo/ngo.module';
import { VolunteersModule } from './modules/volunteers/volunteers.module';
import { LogisticsModule } from './modules/logistics/logistics.module';
import { InventoryModule } from './modules/inventory/inventory.module';

import { OrganisationsModule } from './modules/organisations/organisations.module';
import { AllocationsModule } from './modules/allocations/allocations.module';

import { MarketplaceModule } from './modules/marketplace/marketplace.module';

import { NotificationsModule } from './modules/notifications/notifications.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AdminModule } from './modules/admin/admin.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    PrismaModule,
    RedisModule,

    // Core Domain Modules
    AuthModule,
    UsersModule,
    DonorsModule,
    DonationsModule,
    NgoModule,
    VolunteersModule,
    LogisticsModule,
    InventoryModule,
    OrganisationsModule,
    AllocationsModule,
    MarketplaceModule,
    NotificationsModule,
    UploadsModule,
    ReportsModule,
    AdminModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}

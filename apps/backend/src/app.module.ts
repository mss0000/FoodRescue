// Root module. Modular monolith (SRS section 31) — one process, clean module boundaries.
// Add new feature modules here as they're implemented; keep the phase grouping so the
// build order in README.md stays obvious at a glance.
import { Module } from '@nestjs/common';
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
import { OrdersModule } from './modules/orders/orders.module';

import { NotificationsModule } from './modules/notifications/notifications.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    PrismaModule,
    RedisModule,

    // PHASE 1
    AuthModule,
    UsersModule,
    DonorsModule,
    DonationsModule,

    // PHASE 2
    NgoModule,
    VolunteersModule,
    LogisticsModule,
    InventoryModule,

    // PHASE 3
    OrganisationsModule,
    AllocationsModule,

    // PHASE 4
    MarketplaceModule,
    OrdersModule,

    // PHASE 5
    NotificationsModule,
    TrackingModule,
    UploadsModule,
    ReportsModule,
    AdminModule,
  ],
})
export class AppModule {}

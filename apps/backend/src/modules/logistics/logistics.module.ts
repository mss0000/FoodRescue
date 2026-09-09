import { Module } from '@nestjs/common';
import { LogisticsController } from './logistics.controller';
import { LogisticsService } from './logistics.service';
import { PickupService } from './pickup.service';
import { DeliveryService } from './delivery.service';

@Module({
  controllers: [LogisticsController],
  providers: [LogisticsService, PickupService, DeliveryService],
  exports: [LogisticsService, PickupService, DeliveryService],
})
export class LogisticsModule {}

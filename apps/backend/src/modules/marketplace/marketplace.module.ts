import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { ClaimsController } from './claims.controller';
import { MarketplaceService } from './marketplace.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [MarketplaceController, ClaimsController],
  providers: [MarketplaceService],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}

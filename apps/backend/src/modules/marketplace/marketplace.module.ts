import { Module } from '@nestjs/common';
import { MarketplaceController } from './marketplace.controller';
import { ClaimsController } from './claims.controller';
import { MarketplaceService } from './marketplace.service';

@Module({
  controllers: [MarketplaceController, ClaimsController],
  providers: [MarketplaceService],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}

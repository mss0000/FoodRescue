import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MarketplaceService } from './marketplace.service';

@Controller('public-claims')
export class ClaimsController {
  constructor(private marketplaceService: MarketplaceService) {}

  @UseGuards(JwtAuthGuard)
  @Get('my-claims')
  getMyClaims(@CurrentUser() user: any) {
    return this.marketplaceService.getMyClaims(user.id || user.userId);
  }
}


import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MarketplaceService } from './marketplace.service';

@Controller('public-listings')
export class MarketplaceController {
  constructor(private marketplaceService: MarketplaceService) {}

  @Get()
  browse(
    @Query('mode') mode?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.marketplaceService.browse({ mode, category, search });
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.marketplaceService.getById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  publish(@Body() body: any) {
    return this.marketplaceService.publish(body.ngoId || 'seed-central-ngo', body);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/claim')
  claim(
    @Param('id') listingId: string,
    @Body('quantity') quantity: number,
    @CurrentUser() user: any,
  ) {
    return this.marketplaceService.claim(user.id || user.userId, { listingId, quantity });
  }
}

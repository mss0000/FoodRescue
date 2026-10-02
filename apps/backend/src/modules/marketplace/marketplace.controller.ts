import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { MarketplaceService } from './marketplace.service';

@Controller('public-listings')
export class MarketplaceController {
  constructor(private marketplaceService: MarketplaceService) {}

  @Get()
  @Public()
  browse(
    @Query('mode') mode?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.marketplaceService.browse({ mode, category, search });
  }

  @Get(':id')
  @Public()
  getOne(@Param('id') id: string) {
    return this.marketplaceService.getById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post()
  publish(@Body() body: any) {
    return this.marketplaceService.publish(body.ngoId || 'seed-central-ngo', body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.PUBLIC_USER)
  @Post(':id/claim')
  claim(
    @Param('id') listingId: string,
    @Body('quantity') quantity: number,
    @CurrentUser() user: any,
  ) {
    return this.marketplaceService.claim(user.id || user.userId, { listingId, quantity });
  }
}

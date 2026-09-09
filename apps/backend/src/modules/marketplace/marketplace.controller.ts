import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MarketplaceService } from './marketplace.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { CreateClaimDto } from './dto/create-claim.dto';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('marketplace')
export class MarketplaceController {
  constructor(private marketplaceService: MarketplaceService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Post('listings')
  publish(@Body() dto: CreateListingDto) {
    return this.marketplaceService.publish('seed-central-ngo', dto); // TODO: real NGO lookup
  }

  // FR14/FR19 — public browse, no auth required
  @Get('listings')
  browse() {
    return this.marketplaceService.browse();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PUBLIC_USER')
  @Post('claims')
  claim(@CurrentUser() user: any, @Body() dto: CreateClaimDto) {
    return this.marketplaceService.claim(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PUBLIC_USER')
  @Post('orders')
  order(@CurrentUser() user: any, @Body() dto: CreateOrderDto) {
    return this.marketplaceService.order(user.userId, dto);
  }
}

import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';

@Controller('donations')
export class DonationsController {
  constructor(private donationsService: DonationsService) {}

  // FR3 — TODO: resolve ngoId via a "the one Central NGO" lookup helper instead of a literal
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DONOR')
  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateDonationDto) {
    return this.donationsService.create(user.userId, 'seed-central-ngo', dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DONOR')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDonationDto) {
    return this.donationsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DONOR')
  @Get('mine')
  listMine(@CurrentUser() user: any) {
    return this.donationsService.listForDonor(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.donationsService.getById(id);
  }

  // FR4 — NGO review queue
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Get('queue/pending')
  pendingQueue() {
    return this.donationsService.listPendingVerification();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body() dto: VerifyDonationDto) {
    return this.donationsService.verify(id, dto);
  }
}

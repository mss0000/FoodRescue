import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';

@Controller('donations')
export class DonationsController {
  constructor(private donationsService: DonationsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DONOR)
  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateDonationDto) {
    return this.donationsService.create(user.id || user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  listMine(@CurrentUser() user: any) {
    return this.donationsService.listForDonor(user.id || user.userId);
  }

  @Get()
  listAll() {
    return this.donationsService.findAll();
  }

  @Get('queue/pending')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  pendingQueue() {
    return this.donationsService.listPendingVerification();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.donationsService.getById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DONOR)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDonationDto) {
    return this.donationsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body() dto: VerifyDonationDto) {
    return this.donationsService.verify(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Patch(':id/urgent')
  toggleUrgent(@Param('id') id: string, @Body('isUrgent') isUrgent: boolean) {
    return this.donationsService.toggleUrgent(id, isUrgent);
  }
}

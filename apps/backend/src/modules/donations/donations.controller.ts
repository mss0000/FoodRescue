import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';

@Controller('donations')
export class DonationsController {
  constructor(private donationsService: DonationsService) {}

  @UseGuards(JwtAuthGuard)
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
  pendingQueue() {
    return this.donationsService.listPendingVerification();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.donationsService.getById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDonationDto) {
    return this.donationsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body() dto: VerifyDonationDto) {
    return this.donationsService.verify(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/urgent')
  toggleUrgent(@Param('id') id: string, @Body('isUrgent') isUrgent: boolean) {
    return this.donationsService.toggleUrgent(id, isUrgent);
  }
}

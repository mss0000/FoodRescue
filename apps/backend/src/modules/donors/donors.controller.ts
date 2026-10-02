import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DonorsService } from './donors.service';
import { CreateDonorProfileDto } from './dto/create-donor-profile.dto';

@Controller('donors')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.DONOR)
export class DonorsController {
  constructor(private donorsService: DonorsService) {}

  @Post('profile')
  createProfile(@CurrentUser() user: any, @Body() dto: CreateDonorProfileDto) {
    return this.donorsService.createProfile(user.id || user.userId, dto);
  }

  @Get('profile/me')
  getMyProfile(@CurrentUser() user: any) {
    return this.donorsService.getByUserId(user.id || user.userId);
  }
}

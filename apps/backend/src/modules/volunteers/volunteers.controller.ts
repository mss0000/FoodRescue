import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { VolunteersService } from './volunteers.service';
import { CreateVolunteerProfileDto } from './dto/create-volunteer-profile.dto';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';

@Controller('volunteers')
export class VolunteersController {
  constructor(private volunteersService: VolunteersService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VOLUNTEER')
  @Post('profile')
  createProfile(@CurrentUser() user: any, @Body() dto: CreateVolunteerProfileDto) {
    return this.volunteersService.createProfile(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VOLUNTEER')
  @Patch('availability')
  setAvailability(@CurrentUser() user: any, @Body() dto: UpdateAvailabilityDto) {
    return this.volunteersService.setAvailability(user.userId, dto.isAvailable);
  }

  // BR5 — NGO-side verification queue
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Get('queue/pending')
  pendingQueue() {
    return this.volunteersService.listPendingVerification();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body() body: { approve: boolean }) {
    return this.volunteersService.verify(id, body.approve);
  }
}

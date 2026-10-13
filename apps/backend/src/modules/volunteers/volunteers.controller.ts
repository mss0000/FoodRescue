import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { VolunteersService } from './volunteers.service';
import { VerifyVolunteerDto } from './dto/verify-volunteer.dto';

@Controller('volunteers')
export class VolunteersController {
  constructor(private volunteersService: VolunteersService) {}

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return this.volunteersService.getProfile(user.id || user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(@CurrentUser() user: any, @Body() data: any) {
    return this.volunteersService.updateProfile(user.id || user.userId, data);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('availability')
  setAvailability(@CurrentUser() user: any, @Body('isAvailable') isAvailable: boolean) {
    return this.volunteersService.setAvailability(user.id || user.userId, isAvailable);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get('available')
  listAvailable() {
    return this.volunteersService.listAvailable();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get()
  listAll() {
    return this.volunteersService.listAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Patch(':id/verify')
  verify(
    @Param('id') id: string,
    @Body() body: VerifyVolunteerDto,
    @CurrentUser() reviewer: any,
  ) {
    return this.volunteersService.verify(id, body.approve, reviewer.userId || reviewer.id);
  }
}

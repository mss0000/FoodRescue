import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { VolunteersService } from './volunteers.service';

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

  @Get('available')
  listAvailable() {
    return this.volunteersService.listAvailable();
  }

  @Get()
  listAll() {
    return this.volunteersService.listAll();
  }

  @UseGuards(JwtAuthGuard)
  @UseGuards(RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body('approve') approve: boolean) {
    return this.volunteersService.verify(id, approve);
  }
}

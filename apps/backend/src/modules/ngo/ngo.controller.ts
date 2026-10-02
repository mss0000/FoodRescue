import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { NgoService } from './ngo.service';
import { AddStaffDto } from './dto/add-staff.dto';

@Controller('ngo')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NgoController {
  constructor(private ngoService: NgoService) {}

  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get('profile')
  getProfile() {
    return this.ngoService.getProfile();
  }

  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post('staff')
  addStaff(@Body() dto: AddStaffDto) {
    return this.ngoService.addStaff(dto);
  }

  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Delete('staff/:userId')
  removeStaff(@Param('userId') userId: string) {
    return this.ngoService.removeStaff(userId);
  }
}

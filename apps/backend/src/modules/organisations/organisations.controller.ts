import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { OrganisationsService } from './organisations.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { CreateRequirementDto } from './dto/create-requirement.dto';

@Controller('organisations')
export class OrganisationsController {
  constructor(private organisationsService: OrganisationsService) {}

  @Post()
  register(@Body() dto: RegisterOrganisationDto) {
    // TODO: swap 'seed-central-ngo' for a real single-NGO lookup helper
    return this.organisationsService.register('seed-central-ngo', dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Get()
  list() {
    return this.organisationsService.list();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Patch(':id/approve')
  approve(@Param('id') id: string) {
    return this.organisationsService.approve(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Patch(':id/reject')
  reject(@Param('id') id: string) {
    return this.organisationsService.reject(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Patch(':id/suspend')
  suspend(@Param('id') id: string) {
    return this.organisationsService.suspend(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORG_REPRESENTATIVE')
  @Post(':id/requirements')
  addRequirement(@Param('id') id: string, @Body() dto: CreateRequirementDto) {
    return this.organisationsService.addRequirement(id, dto);
  }
}

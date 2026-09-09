import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { AllocationsService } from './allocations.service';
import { AllocationService } from './allocation.service';
import { CreateAllocationDto } from './dto/create-allocation.dto';

@Controller('allocations')
export class AllocationsController {
  constructor(
    private allocationsService: AllocationsService,
    private allocationService: AllocationService, // the scoring engine
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Post()
  create(@Body() dto: CreateAllocationDto) {
    return this.allocationsService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Get('suggest/:inventoryItemId')
  suggest(@Param('inventoryItemId') inventoryItemId: string) {
    return this.allocationService.suggestOrganisations(inventoryItemId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF', 'ORG_REPRESENTATIVE')
  @Get('organisation/:organisationId')
  listForOrganisation(@Param('organisationId') organisationId: string) {
    return this.allocationsService.listForOrganisation(organisationId);
  }
}

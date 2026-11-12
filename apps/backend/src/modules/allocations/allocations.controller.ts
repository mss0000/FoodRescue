import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { AllocationsService } from './allocations.service';
import { AllocationService } from './allocation.service';
import { CreateAllocationDto } from './dto/create-allocation.dto';

@Controller('allocations')
export class AllocationsController {
  constructor(
    private allocationsService: AllocationsService,
    private allocationService: AllocationService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post()
  create(@Body() dto: CreateAllocationDto) {
    return this.allocationsService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get('suggest/:inventoryItemId')
  suggest(@Param('inventoryItemId') inventoryItemId: string) {
    return this.allocationService.suggestOrganisations(inventoryItemId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get('requests/open')
  listOpenRequests(@Query('inventoryItemId') inventoryItemId?: string) {
    return this.allocationsService.listOpenRequests(inventoryItemId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Get()
  listAll() {
    return this.allocationsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Get('organisation/:organisationId')
  listForOrganisation(@Param('organisationId') organisationId: string) {
    return this.allocationsService.listForOrganisation(organisationId);
  }
}

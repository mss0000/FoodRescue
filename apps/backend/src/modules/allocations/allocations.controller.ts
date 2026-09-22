import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AllocationsService } from './allocations.service';
import { AllocationService } from './allocation.service';
import { CreateAllocationDto } from './dto/create-allocation.dto';

@Controller('allocations')
export class AllocationsController {
  constructor(
    private allocationsService: AllocationsService,
    private allocationService: AllocationService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateAllocationDto) {
    return this.allocationsService.create(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('suggest/:inventoryItemId')
  suggest(@Param('inventoryItemId') inventoryItemId: string) {
    return this.allocationService.suggestOrganisations(inventoryItemId);
  }

  @UseGuards(JwtAuthGuard)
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

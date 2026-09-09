import { Module } from '@nestjs/common';
import { AllocationsController } from './allocations.controller';
import { AllocationsService } from './allocations.service';
import { AllocationService } from './allocation.service';
import { InventoryModule } from '../inventory/inventory.module';
import { OrganisationsModule } from '../organisations/organisations.module';

@Module({
  imports: [InventoryModule, OrganisationsModule],
  controllers: [AllocationsController],
  providers: [AllocationsService, AllocationService],
  exports: [AllocationsService],
})
export class AllocationsModule {}

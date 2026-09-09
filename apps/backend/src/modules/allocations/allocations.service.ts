// FR10 — NGO controls allocation decisions (not the donor).
// BR10: same quantity cannot be allocated to two organisations — enforced by going
// through InventoryService's transactional reserveForAllocation() first.
// BR4: organisation must be verified/approved before receiving allocated food.
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { OrganisationsService } from '../organisations/organisations.service';
import { CreateAllocationDto } from './dto/create-allocation.dto';

@Injectable()
export class AllocationsService {
  constructor(
    private prisma: PrismaService,
    private inventoryService: InventoryService,
    private organisationsService: OrganisationsService,
  ) {}

  async create(dto: CreateAllocationDto) {
    const approved = await this.organisationsService.isApproved(dto.organisationId); // BR4
    if (!approved) throw new BadRequestException('Organisation is not approved to receive allocations');

    await this.inventoryService.reserveForAllocation(dto.inventoryItemId, dto.quantity); // BR9/BR10

    const allocation = await this.prisma.foodAllocation.create({
      data: { inventoryItemId: dto.inventoryItemId, organisationId: dto.organisationId, quantity: dto.quantity },
    });

    // TODO: FR18 — notify organisation (ALLOCATION_CREATED)
    // TODO: trigger Delivery creation via LogisticsService — FR12 chain starts here
    return allocation;
  }

  listForOrganisation(organisationId: string) {
    return this.prisma.foodAllocation.findMany({ where: { organisationId } });
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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
    const approved = await this.organisationsService.isApproved(dto.organisationId);
    if (!approved) throw new BadRequestException('Organisation is not approved to receive allocations');

    const org = await this.prisma.registeredOrganisation.findUnique({
      where: { id: dto.organisationId },
    });
    if (!org) throw new NotFoundException('Organisation not found');

    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.inventoryItemId },
      include: { donation: true },
    });
    if (!item) throw new NotFoundException('Inventory item not found');

    // Reserve quantity AND create the allocation/delivery in ONE transaction:
    // previously the reservation committed on its own, so any later failure left
    // inventory reserved with no matching allocation (stock leak).
    return this.prisma.$transaction(async (tx) => {
      await this.inventoryService.reserveForAllocation(
        dto.inventoryItemId,
        Number(dto.quantity),
        tx,
      );

      const allocation = await tx.foodAllocation.create({
        data: {
          inventoryItemId: dto.inventoryItemId,
          organisationId: dto.organisationId,
          requestId: dto.requestId,
          quantity: Number(dto.quantity),
          unit: dto.unit || item.unit,
          matchScore: dto.matchScore,
          status: 'ALLOCATED',
        },
      });

      // Automatically create Delivery task
      const delivery = await tx.delivery.create({
        data: {
          allocationId: allocation.id,
          organisationId: dto.organisationId,
          pickupAddress: item.donation.pickupAddress,
          deliveryAddress: org.address,
          requiredVolunteers: dto.quantity > 50 ? 2 : 1,
          status: 'CREATED',
          quantityDispatched: Number(dto.quantity),
        },
      });

      // If tied to a food request, mark request fulfilled or partially fulfilled
      if (dto.requestId) {
        const req = await tx.foodRequest.findUnique({ where: { id: dto.requestId } });
        if (req) {
          const newStatus = dto.quantity >= req.quantity ? 'FULFILLED' : 'PARTIALLY_FULFILLED';
          await tx.foodRequest.update({
            where: { id: dto.requestId },
            data: { status: newStatus },
          });
        }
      }

      // Notify recipient organisation
      if (org.userId) {
        await tx.notification.create({
          data: {
            userId: org.userId,
            title: 'New Food Allocation!',
            message: `${dto.quantity} ${dto.unit || item.unit} of "${item.donation.foodName}" has been allocated to ${org.name}.`,
            type: 'ALLOCATION_CREATED',
          },
        });
      }

      // Notify available volunteers about new delivery
      const availableVolunteers = await tx.volunteerProfile.findMany({
        where: { isAvailable: true, verificationStatus: 'VERIFIED' },
        include: { user: true },
      });

      for (const vol of availableVolunteers.slice(0, 3)) {
        await tx.notification.create({
          data: {
            userId: vol.userId,
            title: 'New Delivery Task Available',
            message: `Delivery needed: Pick up from ${item.donation.pickupAddress} to ${org.name} (${org.address}).`,
            type: 'DELIVERY_ASSIGNED',
          },
        });
      }

      return { allocation, delivery };
    });
  }

  listForOrganisation(organisationId: string) {
    return this.prisma.foodAllocation.findMany({
      where: { organisationId },
      include: {
        inventoryItem: { include: { donation: true } },
        delivery: {
          include: {
            volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
            proofsOfDelivery: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAll() {
    return this.prisma.foodAllocation.findMany({
      include: {
        organisation: true,
        inventoryItem: { include: { donation: true } },
        delivery: {
          include: {
            volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

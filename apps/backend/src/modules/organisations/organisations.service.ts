import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class OrganisationsService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userIdOrOrgId: string) {
    const org = await this.prisma.registeredOrganisation.findFirst({
      where: { OR: [{ id: userIdOrOrgId }, { userId: userIdOrOrgId }] },
      include: {
        beneficiaryGroups: true,
        foodRequests: { orderBy: { createdAt: 'desc' } },
        allocations: {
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
        },
        distributions: {
          include: { beneficiaryGroup: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!org) throw new NotFoundException('Organisation not found');
    return org;
  }

  async updateProfile(id: string, data: any) {
    return this.prisma.registeredOrganisation.update({
      where: { id },
      data,
    });
  }

  list(status?: string) {
    return this.prisma.registeredOrganisation.findMany({
      where: status ? { verificationStatus: status } : undefined,
      include: {
        beneficiaryGroups: true,
        foodRequests: true,
        user: { select: { email: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async isApproved(id: string): Promise<boolean> {
    const org = await this.prisma.registeredOrganisation.findUnique({ where: { id } });
    if (!org) return false;
    return org.verificationStatus === 'APPROVED';
  }

  async verify(id: string, status: 'APPROVED' | 'REJECTED' | 'SUSPENDED') {
    const org = await this.prisma.registeredOrganisation.update({
      where: { id },
      data: { verificationStatus: status },
      include: { user: true },
    });

    if (org.userId) {
      await this.prisma.notification.create({
        data: {
          userId: org.userId,
          title: status === 'APPROVED' ? 'Organisation Verified!' : `Organisation Verification: ${status}`,
          message:
            status === 'APPROVED'
              ? 'Your organisation is approved to receive food allocations from Hope Central.'
              : `Your organisation verification status was updated to: ${status}`,
          type: 'GENERAL',
        },
      });
    }

    return org;
  }

  // --- Beneficiary Groups ---
  async getBeneficiaryGroups(organisationId: string) {
    return this.prisma.beneficiaryGroup.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createBeneficiaryGroup(organisationId: string, data: { name: string; numberOfPeople: number; location: string; dietaryRequirements?: string; notes?: string }) {
    return this.prisma.beneficiaryGroup.create({
      data: {
        organisationId,
        name: data.name,
        numberOfPeople: Number(data.numberOfPeople),
        location: data.location,
        dietaryRequirements: data.dietaryRequirements || 'GENERAL',
        notes: data.notes,
      },
    });
  }

  // --- Food Requests ---
  async getRequirements(organisationId: string) {
    return this.prisma.foodRequest.findMany({
      where: { organisationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addRequirement(organisationId: string, data: { foodType?: string; category?: string; quantity: number; unit?: string; numberOfBeneficiaries?: number; requiredBy?: string; priority?: string; specialNotes?: string }) {
    const org = await this.prisma.registeredOrganisation.findUnique({ where: { id: organisationId } });
    if (!org) throw new NotFoundException('Organisation not found');

    const req = await this.prisma.foodRequest.create({
      data: {
        organisationId,
        foodType: data.foodType || 'VEG',
        category: data.category,
        quantity: Number(data.quantity),
        unit: data.unit || 'MEALS',
        numberOfBeneficiaries: Number(data.numberOfBeneficiaries || org.capacity || 1),
        requiredBy: data.requiredBy ? new Date(data.requiredBy) : undefined,
        priority: data.priority || 'NORMAL',
        specialNotes: data.specialNotes,
        status: 'PENDING',
      },
    });

    // Notify NGO staff
    const ngoStaff = await this.prisma.user.findFirst({ where: { role: 'CENTRAL_NGO' } });
    if (ngoStaff) {
      await this.prisma.notification.create({
        data: {
          userId: ngoStaff.id,
          title: `New Food Request: ${org.name}`,
          message: `${org.name} requested ${req.quantity} ${req.unit} (${req.priority} priority).`,
          type: 'GENERAL',
        },
      });
    }

    return req;
  }

  // --- Delivery Receipt Confirmation ---
  async confirmDeliveryReceipt(deliveryId: string, organisationId: string, data: { quantityReceived: number; receiptNotes?: string }) {
    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
        include: { allocation: { include: { inventoryItem: true } } },
      });

      if (!delivery) throw new NotFoundException('Delivery not found');

      if (data.quantityReceived > delivery.quantityDispatched) {
        throw new BadRequestException('Received quantity cannot exceed dispatched delivery quantity');
      }

      const updatedDelivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          status: 'RECEIPT_CONFIRMED',
          quantityReceived: Number(data.quantityReceived),
          receiptNotes: data.receiptNotes,
          receiptConfirmedAt: new Date(),
          completedAt: new Date(),
        },
      });

      // Update allocation status
      await tx.foodAllocation.update({
        where: { id: delivery.allocationId },
        data: { status: 'CONFIRMED' },
      });

      // Update inventory item delivered quantity & record transaction
      if (delivery.allocation?.inventoryItem) {
        await tx.inventoryItem.update({
          where: { id: delivery.allocation.inventoryItemId },
          data: { deliveredQuantity: { increment: Number(data.quantityReceived) } },
        });

        await tx.inventoryTransaction.create({
          data: {
            inventoryItemId: delivery.allocation.inventoryItemId,
            type: 'DELIVERED',
            quantity: Number(data.quantityReceived),
            unit: delivery.allocation.unit,
            note: `Receipt confirmed by organisation. Dispatched: ${delivery.quantityDispatched}, Received: ${data.quantityReceived}`,
          },
        });
      }

      return updatedDelivery;
    });
  }

  // --- Record Distribution to Beneficiaries ---
  async recordDistribution(organisationId: string, data: { deliveryId?: string; beneficiaryGroupId?: string; quantityReceived: number; quantityDistributed: number; quantityRemaining?: number; quantityDamaged?: number; numberOfBeneficiaries: number; distributionNotes?: string }) {
    if (data.quantityDistributed > data.quantityReceived) {
      throw new BadRequestException('Distributed quantity cannot exceed received quantity');
    }

    return this.prisma.$transaction(async (tx) => {
      const record = await tx.distributionRecord.create({
        data: {
          organisationId,
          deliveryId: data.deliveryId,
          beneficiaryGroupId: data.beneficiaryGroupId,
          quantityReceived: Number(data.quantityReceived),
          quantityDistributed: Number(data.quantityDistributed),
          quantityRemaining: Number(data.quantityRemaining || 0),
          quantityDamaged: Number(data.quantityDamaged || 0),
          numberOfBeneficiaries: Number(data.numberOfBeneficiaries),
          distributionNotes: data.distributionNotes,
          distributionTime: new Date(),
        },
      });

      // Update inventory item if delivery is linked
      if (data.deliveryId) {
        const delivery = await tx.delivery.findUnique({
          where: { id: data.deliveryId },
          include: { allocation: { include: { inventoryItem: true } } },
        });

        if (delivery?.allocation?.inventoryItemId) {
          await tx.inventoryItem.update({
            where: { id: delivery.allocation.inventoryItemId },
            data: { distributedQuantity: { increment: Number(data.quantityDistributed) } },
          });

          await tx.inventoryTransaction.create({
            data: {
              inventoryItemId: delivery.allocation.inventoryItemId,
              type: 'DISTRIBUTED',
              quantity: Number(data.quantityDistributed),
              unit: delivery.allocation.unit,
              note: `Final beneficiary distribution: ${data.quantityDistributed} ${delivery.allocation.unit} served to ${data.numberOfBeneficiaries} people.`,
            },
          });

          // Update donation status to COMPLETED
          await tx.donation.update({
            where: { id: delivery.allocation.inventoryItem.donationId },
            data: { status: 'COMPLETED' },
          });
        }
      }

      return record;
    });
  }
}

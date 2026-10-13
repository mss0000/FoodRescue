import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

// Fields an organisation user may update on their own profile. Everything else
// (verificationStatus, ngoId, userId, id, createdAt) is privileged — previously
// updateProfile() passed the raw body to Prisma, allowing self-approval.
const ORG_SELF_UPDATE_FIELDS = [
  'name',
  'orgType',
  'contactPerson',
  'phone',
  'address',
  'licenseInfo',
  'capacity',
] as const;

@Injectable()
export class OrganisationsService {
  constructor(private prisma: PrismaService) {}

  private isStaff(role?: string) {
    return role === 'CENTRAL_NGO' || role === 'PLATFORM_ADMIN';
  }

  /**
   * Ownership guard: NGO/admin staff may manage any organisation; anyone else
   * may only manage the organisation that belongs to their own user account.
   */
  async assertCallerMayManageOrg(organisationId: string, caller?: {
    id?: string;
    userId?: string;
    role?: string;
  }) {
    if (caller && this.isStaff(caller.role)) return;

    const org = await this.prisma.registeredOrganisation.findUnique({
      where: { id: organisationId },
      select: { userId: true },
    });
    if (!org) throw new NotFoundException('Organisation not found');

    const callerId = caller?.userId || caller?.id;
    if (!caller || org.userId !== callerId) {
      throw new ForbiddenException('You do not manage this organisation');
    }
  }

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

  async updateProfile(id: string, data: any, caller?: { id?: string; userId?: string; role?: string }) {
    await this.assertCallerMayManageOrg(id, caller);

    // Whitelist updatable fields so an org user cannot self-approve by sending
    // verificationStatus (or otherwise tamper with ngoId/userId/id).
    const safe: any = {};
    for (const field of ORG_SELF_UPDATE_FIELDS) {
      if (data?.[field] !== undefined) safe[field] = data[field];
    }

    return this.prisma.registeredOrganisation.update({
      where: { id },
      data: safe,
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

  async createBeneficiaryGroup(organisationId: string, data: { name: string; numberOfPeople: number; location: string; dietaryRequirements?: string; notes?: string }, caller?: { id?: string; userId?: string; role?: string }) {
    await this.assertCallerMayManageOrg(organisationId, caller);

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
      include: {
        inventoryItem: { include: { donation: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listAvailableFood(userId: string) {
    const organisation = await this.prisma.registeredOrganisation.findUnique({
      where: { userId },
      select: { verificationStatus: true },
    });
    if (!organisation || organisation.verificationStatus !== 'APPROVED') {
      throw new ForbiddenException('An approved recipient organisation is required to browse available food');
    }

    return this.prisma.inventoryItem.findMany({
      where: {
        remainingQuantity: { gt: 0 },
        expiryAt: { gt: new Date() },
      },
      include: { donation: true },
      orderBy: { expiryAt: 'asc' },
    });
  }

  async addRequirement(
    organisationId: string,
    data: {
      inventoryItemId?: string;
      foodType?: string;
      category?: string;
      quantity: number;
      unit?: string;
      numberOfBeneficiaries?: number;
      requiredBy?: string;
      priority?: string;
      specialNotes?: string;
    },
    caller?: { id?: string; userId?: string; role?: string },
  ) {
    await this.assertCallerMayManageOrg(organisationId, caller);

    const org = await this.prisma.registeredOrganisation.findUnique({ where: { id: organisationId } });
    if (!org) throw new NotFoundException('Organisation not found');

    const quantity = Number(data.quantity);
    if (!(quantity > 0)) throw new BadRequestException('Requested quantity must be greater than zero');

    let requestedItem: { id: string; remainingQuantity: number; unit: string; donation: { foodType: string; category: string } } | null = null;
    if (data.inventoryItemId) {
      if (org.verificationStatus !== 'APPROVED') {
        throw new ForbiddenException('An approved organisation is required to request available food');
      }

      requestedItem = await this.prisma.inventoryItem.findFirst({
        where: {
          id: data.inventoryItemId,
          remainingQuantity: { gt: 0 },
          expiryAt: { gt: new Date() },
        },
        include: { donation: { select: { foodType: true, category: true } } },
      });
      if (!requestedItem) throw new NotFoundException('This food is no longer available');
      if (quantity > requestedItem.remainingQuantity) {
        throw new BadRequestException(`Requested quantity exceeds the ${requestedItem.remainingQuantity} ${requestedItem.unit} currently available`);
      }
    }

    const req = await this.prisma.foodRequest.create({
      data: {
        organisationId,
        inventoryItemId: requestedItem?.id,
        foodType: requestedItem?.donation.foodType || data.foodType || 'VEG',
        category: requestedItem?.donation.category || data.category,
        quantity,
        unit: requestedItem?.unit || data.unit || 'MEALS',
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
  async confirmDeliveryReceipt(
    deliveryId: string,
    data: { quantityReceived: number; receiptNotes?: string; organisationId?: string },
    caller?: { id?: string; userId?: string; role?: string },
  ) {
    const existing = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      select: { id: true, organisationId: true },
    });
    if (!existing) throw new NotFoundException('Delivery not found');

    // Ownership: only the receiving organisation (or NGO/admin staff) may confirm
    // receipt. The organisation is derived from the authenticated caller — the
    // body organisationId is never trusted.
    if (!this.isStaff(caller?.role)) {
      const callerId = caller?.userId || caller?.id;
      if (!callerId) throw new ForbiddenException('Authentication required');
      const callerOrg = await this.prisma.registeredOrganisation.findFirst({
        where: { userId: callerId },
        select: { id: true },
      });
      if (!callerOrg || callerOrg.id !== existing.organisationId) {
        throw new ForbiddenException('This delivery is not addressed to your organisation');
      }
    }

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
  async recordDistribution(organisationId: string, data: { deliveryId?: string; beneficiaryGroupId?: string; quantityReceived: number; quantityDistributed: number; quantityRemaining?: number; quantityDamaged?: number; numberOfBeneficiaries: number; distributionNotes?: string }, caller?: { id?: string; userId?: string; role?: string }) {
    await this.assertCallerMayManageOrg(organisationId, caller);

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

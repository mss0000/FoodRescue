import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

type Caller = { id?: string; userId?: string; role?: string };

// Allowed status transitions. Without this any authenticated user could move a
// delivery straight from CREATED to COMPLETED (or invent arbitrary statuses).
const DELIVERY_TRANSITIONS: Record<string, string[]> = {
  CREATED: ['VOLUNTEERS_REQUESTED', 'VOLUNTEERS_ASSIGNED', 'READY_FOR_PICKUP', 'CANCELLED'],
  VOLUNTEERS_REQUESTED: ['VOLUNTEERS_ASSIGNED', 'READY_FOR_PICKUP', 'CANCELLED'],
  VOLUNTEERS_ASSIGNED: ['READY_FOR_PICKUP', 'CANCELLED'],
  READY_FOR_PICKUP: ['PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'],
  PICKED_UP: ['IN_TRANSIT', 'DELIVERED', 'CANCELLED'],
  IN_TRANSIT: ['DELIVERED', 'CANCELLED'],
  DELIVERED: ['RECEIPT_CONFIRMED', 'COMPLETED'],
  RECEIPT_CONFIRMED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

const KNOWN_DELIVERY_STATUSES = Object.keys(DELIVERY_TRANSITIONS);

@Injectable()
export class DeliveryService {
  constructor(private prisma: PrismaService) {}

  private isStaff(role?: string) {
    return role === 'CENTRAL_NGO' || role === 'PLATFORM_ADMIN';
  }

  private async assertVerifiedVolunteer(userId: string) {
    const profile = await this.prisma.volunteerProfile.findUnique({
      where: { userId },
      select: { verificationStatus: true },
    });
    if (!profile || profile.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenException('Volunteer tasks are available after NGO approval');
    }
  }

  /**
   * A volunteer may only act on a delivery they are assigned to; NGO/admin staff
   * may act on any delivery.
   */
  private assertVolunteerAccess(delivery: any, caller?: Caller) {
    if (!caller || this.isStaff(caller.role)) return;

    const callerId = caller.userId || caller.id;
    const assigned = (delivery?.volunteerAssignments || []).some(
      (a: any) => a?.volunteer?.userId === callerId,
    );

    if (!assigned) {
      throw new ForbiddenException('You are not assigned to this delivery');
    }
  }

  listAll(status?: string) {
    return this.prisma.delivery.findMany({
      where: status ? { status } : undefined,
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: {
          include: {
            volunteer: {
              select: {
                id: true,
                userId: true,
                hasVehicle: true,
                vehicleType: true,
                vehicleCapacity: true,
                user: { select: { name: true, email: true, phone: true } },
              },
            },
          },
        },
        proofsOfDelivery: true,
        distributionRecord: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: {
          include: {
            volunteer: {
              select: {
                id: true,
                userId: true,
                hasVehicle: true,
                vehicleType: true,
                vehicleCapacity: true,
                user: { select: { name: true, email: true, phone: true } },
              },
            },
          },
        },
        proofsOfDelivery: true,
        distributionRecord: true,
      },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');
    return delivery;
  }

  async listAvailableForVolunteers() {
    return this.prisma.delivery.findMany({
      where: {
        status: { in: ['CREATED', 'VOLUNTEERS_REQUESTED', 'VOLUNTEERS_ASSIGNED'] },
      },
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: {
          include: {
            volunteer: {
              select: {
                id: true,
                userId: true,
                hasVehicle: true,
                vehicleType: true,
                vehicleCapacity: true,
                user: { select: { name: true, email: true, phone: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assertCanBrowseTasks(userId: string) {
    await this.assertVerifiedVolunteer(userId);
    return this.listAvailableForVolunteers();
  }

  async listForVolunteer(userIdOrVolId: string) {
    const volunteer = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
    });
    if (!volunteer || volunteer.verificationStatus !== 'VERIFIED') return [];

    return this.prisma.delivery.findMany({
      where: {
        volunteerAssignments: { some: { volunteerId: volunteer.id } },
      },
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: {
          include: {
            volunteer: {
              select: {
                id: true,
                userId: true,
                hasVehicle: true,
                vehicleType: true,
                vehicleCapacity: true,
                user: { select: { name: true, email: true, phone: true } },
              },
            },
          },
        },
        proofsOfDelivery: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignVolunteer(deliveryId: string, volunteerId: string, notes?: string) {
    const delivery = await this.getById(deliveryId);
    const volunteer = await this.prisma.volunteerProfile.findUnique({
      where: { id: volunteerId },
    });
    if (!volunteer) throw new NotFoundException('Volunteer not found');
    if (volunteer.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenException('Only approved volunteers can be assigned to deliveries');
    }

    const assignment = await this.prisma.deliveryVolunteer.create({
      data: {
        deliveryId,
        volunteerId,
        status: 'ASSIGNED',
        notes,
      },
    });

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'VOLUNTEERS_ASSIGNED' },
    });

    // Notify volunteer
    if (volunteer.userId) {
      await this.prisma.notification.create({
        data: {
          userId: volunteer.userId,
          title: 'New Delivery Task Assigned',
          message: `You have been assigned to deliver to ${delivery.organisation.name}. Pickup: ${delivery.pickupAddress}.`,
          type: 'DELIVERY_ASSIGNED',
        },
      });
    }

    return assignment;
  }

  async respondToTask(assignmentId: string, accept: boolean, caller?: Caller) {
    const assignment = await this.prisma.deliveryVolunteer.findUnique({
      where: { id: assignmentId },
      include: { delivery: true, volunteer: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    // A volunteer may only respond to their OWN assignment.
    if (!this.isStaff(caller?.role)) {
      const callerId = caller?.userId || caller?.id;
      if ((assignment as any).volunteer?.userId !== callerId) {
        throw new ForbiddenException('This task is not assigned to you');
      }
      if (callerId) await this.assertVerifiedVolunteer(callerId);
    }

    const updated = await this.prisma.deliveryVolunteer.update({
      where: { id: assignmentId },
      data: {
        status: accept ? 'ACCEPTED' : 'DECLINED',
        respondedAt: new Date(),
      },
    });

    if (accept) {
      await this.prisma.delivery.update({
        where: { id: assignment.deliveryId },
        data: { status: 'READY_FOR_PICKUP' },
      });
    }

    return updated;
  }

  async updateStatus(deliveryId: string, status: string, notes?: string, caller?: Caller) {
    if (!KNOWN_DELIVERY_STATUSES.includes(status)) {
      throw new BadRequestException(`Unknown delivery status: ${status}`);
    }

    const delivery = await this.getById(deliveryId);

    // Only the assigned volunteer (or NGO/admin staff) may advance a delivery.
    this.assertVolunteerAccess(delivery, caller);
    if (caller?.role === 'VOLUNTEER') {
      const callerId = caller.userId || caller.id;
      if (callerId) await this.assertVerifiedVolunteer(callerId);
    }

    // Enforce the state machine (a no-op to the current status is allowed).
    if (status !== delivery.status) {
      const allowed = DELIVERY_TRANSITIONS[delivery.status] || [];
      if (!allowed.includes(status)) {
        throw new BadRequestException(
          `Cannot transition delivery from ${delivery.status} to ${status}`,
        );
      }
    }

    const updated = await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status,
        completedAt: status === 'DELIVERED' || status === 'COMPLETED' ? new Date() : undefined,
      },
    });

    // If picked up, update donation status to PICKED_UP
    if (status === 'PICKED_UP' && delivery.allocation?.inventoryItem?.donationId) {
      await this.prisma.donation.update({
        where: { id: delivery.allocation.inventoryItem.donationId },
        data: { status: 'PICKED_UP' },
      });
    }

    // If delivered, notify organisation to confirm receipt
    if (status === 'DELIVERED' && delivery.organisation?.userId) {
      await this.prisma.notification.create({
        data: {
          userId: delivery.organisation.userId,
          title: 'Delivery Arrived!',
          message: `Food delivery from ${delivery.pickupAddress} has arrived. Please confirm quantity received.`,
          type: 'DELIVERY_STATUS',
        },
      });
    }

    return updated;
  }

  async uploadProofOfDelivery(deliveryId: string, caller: Caller | string, fileUrl: string, notes?: string, signatureName?: string) {
    const delivery = await this.getById(deliveryId);

    // Accept either a caller object (new) or a legacy raw id string.
    const callerObj: Caller | undefined = typeof caller === 'string' ? undefined : caller;
    const uploadedById = typeof caller === 'string' ? caller : caller?.userId || caller?.id;

    if (!uploadedById) throw new BadRequestException('Could not resolve uploader');

    // Only the assigned volunteer (or NGO/admin staff) may upload proof.
    this.assertVolunteerAccess(delivery, callerObj);
    if (callerObj?.role === 'VOLUNTEER') {
      const callerId = callerObj.userId || callerObj.id;
      if (callerId) await this.assertVerifiedVolunteer(callerId);
    }

    const proof = await this.prisma.proofOfDelivery.create({
      data: {
        deliveryId,
        uploadedById,
        fileUrl,
        notes,
        signatureName,
      },
    });

    await this.updateStatus(deliveryId, 'DELIVERED', notes, callerObj);

    return proof;
  }
}

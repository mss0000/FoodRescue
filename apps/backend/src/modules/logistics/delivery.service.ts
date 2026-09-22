import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DeliveryService {
  constructor(private prisma: PrismaService) {}

  listAll(status?: string) {
    return this.prisma.delivery.findMany({
      where: status ? { status } : undefined,
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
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
        volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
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
        volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listForVolunteer(userIdOrVolId: string) {
    const volunteer = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
    });
    if (!volunteer) return [];

    return this.prisma.delivery.findMany({
      where: {
        volunteerAssignments: { some: { volunteerId: volunteer.id } },
      },
      include: {
        organisation: true,
        allocation: { include: { inventoryItem: { include: { donation: true } } } },
        volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
        proofsOfDelivery: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignVolunteer(deliveryId: string, volunteerId: string, notes?: string) {
    const delivery = await this.getById(deliveryId);
    const volunteer = await this.prisma.volunteerProfile.findUnique({
      where: { id: volunteerId },
      include: { user: true },
    });
    if (!volunteer) throw new NotFoundException('Volunteer not found');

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

  async respondToTask(assignmentId: string, accept: boolean) {
    const assignment = await this.prisma.deliveryVolunteer.findUnique({
      where: { id: assignmentId },
      include: { delivery: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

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

  async updateStatus(deliveryId: string, status: string, notes?: string) {
    const delivery = await this.getById(deliveryId);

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

  async uploadProofOfDelivery(deliveryId: string, volunteerId: string, fileUrl: string, notes?: string, signatureName?: string) {
    const delivery = await this.getById(deliveryId);

    const proof = await this.prisma.proofOfDelivery.create({
      data: {
        deliveryId,
        uploadedById: volunteerId,
        fileUrl,
        notes,
        signatureName,
      },
    });

    await this.updateStatus(deliveryId, 'DELIVERED', notes);

    return proof;
  }
}

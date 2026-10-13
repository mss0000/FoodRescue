import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class VolunteersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userIdOrVolId: string) {
    const profile = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        assignments: {
          include: {
            delivery: {
              include: {
                organisation: true,
                allocation: { include: { inventoryItem: { include: { donation: true } } } },
                proofsOfDelivery: true,
              },
            },
          },
          orderBy: { assignedAt: 'desc' },
        },
      },
    });

    if (!profile) throw new NotFoundException('Volunteer profile not found');
    if (
      !profile.identificationInfo &&
      (profile.verificationStatus === 'VERIFIED' ||
        profile.hasVehicle ||
        profile.vehicleType ||
        profile.vehicleCapacity ||
        profile.isAvailable)
    ) {
      const updated = await this.prisma.volunteerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: profile.verificationStatus === 'VERIFIED' ? 'PENDING' : profile.verificationStatus,
          isAvailable: false,
          hasVehicle: false,
          vehicleType: null,
          vehicleCapacity: null,
        },
        include: {
          user: { select: { name: true, email: true, phone: true } },
          assignments: {
            include: {
              delivery: {
                include: {
                  organisation: true,
                  allocation: { include: { inventoryItem: { include: { donation: true } } } },
                  proofsOfDelivery: true,
                },
              },
            },
            orderBy: { assignedAt: 'desc' },
          },
        },
      });
      return { ...updated, assignments: [] };
    }
    return profile.verificationStatus === 'VERIFIED' ? profile : { ...profile, assignments: [] };
  }

  async updateProfile(userIdOrVolId: string, data: { vehicleType?: string; vehicleCapacity?: string; hasVehicle?: boolean; identificationInfo?: string; isAvailable?: boolean }) {
    const profile = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
    });
    if (!profile) throw new NotFoundException('Volunteer profile not found');
    if (profile.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenException('Profile changes are available after NGO approval');
    }

    return this.prisma.volunteerProfile.update({
      where: { id: profile.id },
      data,
    });
  }

  async setAvailability(userIdOrVolId: string, isAvailable: boolean) {
    const profile = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
    });
    if (!profile) throw new NotFoundException('Volunteer profile not found');
    if (profile.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenException('Volunteer availability is enabled after NGO approval');
    }

    return this.prisma.volunteerProfile.update({
      where: { id: profile.id },
      data: { isAvailable },
    });
  }

  listAvailable() {
    return this.prisma.volunteerProfile.findMany({
      where: { isAvailable: true, verificationStatus: 'VERIFIED' },
      include: { user: { select: { name: true, email: true, phone: true } } },
    });
  }

  async listAll() {
    await this.prisma.volunteerProfile.updateMany({
      where: { identificationInfo: null, verificationStatus: 'VERIFIED' },
      data: {
        verificationStatus: 'PENDING',
        isAvailable: false,
        hasVehicle: false,
        vehicleType: null,
        vehicleCapacity: null,
      },
    });
    return this.prisma.volunteerProfile.findMany({
      select: {
        id: true,
        identificationInfo: true,
        hasVehicle: true,
        vehicleType: true,
        vehicleCapacity: true,
        verificationStatus: true,
        isAvailable: true,
        user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
      },
      orderBy: { user: { createdAt: 'desc' } },
    });
  }

  async verify(volunteerProfileId: string, approve: boolean, reviewerId: string) {
    const existing = await this.prisma.volunteerProfile.findUnique({
      where: { id: volunteerProfileId },
      select: { id: true, userId: true, verificationStatus: true },
    });
    if (!existing) throw new NotFoundException('Volunteer application not found');
    if (existing.verificationStatus !== 'PENDING') {
      throw new ForbiddenException('Only pending volunteer applications can be reviewed');
    }

    const status = approve ? 'VERIFIED' : 'REJECTED';
    const profile = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.volunteerProfile.update({
        where: { id: volunteerProfileId },
        data: { verificationStatus: status, isAvailable: false },
        select: {
          id: true,
          identificationInfo: true,
          hasVehicle: true,
          vehicleType: true,
          vehicleCapacity: true,
          verificationStatus: true,
          isAvailable: true,
          user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
        },
      });
      await tx.auditLog.create({
        data: {
          userId: reviewerId,
          action: approve ? 'VOLUNTEER_APPLICATION_APPROVED' : 'VOLUNTEER_APPLICATION_REJECTED',
          entity: 'VolunteerProfile',
          entityId: volunteerProfileId,
          details: JSON.stringify({ applicantUserId: existing.userId }),
        },
      });
      return updated;
    });

    if (profile.user.id) {
      await this.prisma.notification.create({
        data: {
          userId: profile.user.id,
          title: approve ? 'Volunteer Application Approved!' : 'Volunteer Application Status',
          message: approve
            ? 'You are now verified! You can view and accept food delivery rescue tasks.'
            : 'Your volunteer application was not approved at this time.',
          type: 'GENERAL',
        },
      });
    }

    return profile;
  }
}

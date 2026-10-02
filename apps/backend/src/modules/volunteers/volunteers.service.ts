import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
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
    return profile;
  }

  async updateProfile(userIdOrVolId: string, data: { vehicleType?: string; vehicleCapacity?: string; hasVehicle?: boolean; identificationInfo?: string; isAvailable?: boolean }) {
    const profile = await this.prisma.volunteerProfile.findFirst({
      where: { OR: [{ id: userIdOrVolId }, { userId: userIdOrVolId }] },
    });
    if (!profile) throw new NotFoundException('Volunteer profile not found');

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

  listAll() {
    return this.prisma.volunteerProfile.findMany({
      include: { user: { select: { name: true, email: true, phone: true } } },
      orderBy: { id: 'desc' },
    });
  }

  async verify(volunteerProfileId: string, approve: boolean) {
    const profile = await this.prisma.volunteerProfile.update({
      where: { id: volunteerProfileId },
      data: { verificationStatus: approve ? 'VERIFIED' : 'REJECTED' },
      include: { user: true },
    });

    if (profile.userId) {
      await this.prisma.notification.create({
        data: {
          userId: profile.userId,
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

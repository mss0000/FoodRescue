// FR1 volunteer profile + BR5 (volunteers must be verified before assignment).
// The actual pickup/delivery assignment mechanics live in logistics.module.ts —
// this module only owns the volunteer's own profile/verification/availability state.
import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateVolunteerProfileDto } from './dto/create-volunteer-profile.dto';

@Injectable()
export class VolunteersService {
  constructor(private prisma: PrismaService) {}

  async createProfile(userId: string, dto: CreateVolunteerProfileDto) {
    const existing = await this.prisma.volunteerProfile.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Volunteer profile already exists for this user');

    return this.prisma.volunteerProfile.create({
      data: {
        userId,
        identificationInfo: dto.identificationInfo,
        hasVehicle: dto.hasVehicle ?? false,
        vehicleInfo: dto.vehicleInfo,
      },
    });
  }

  async setAvailability(userId: string, isAvailable: boolean) {
    const profile = await this.prisma.volunteerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Volunteer profile not found');
    return this.prisma.volunteerProfile.update({ where: { userId }, data: { isAvailable } });
  }

  // BR5 — NGO staff verify a volunteer before they can be assigned tasks
  async verify(volunteerProfileId: string, approve: boolean) {
    return this.prisma.volunteerProfile.update({
      where: { id: volunteerProfileId },
      data: { verificationStatus: approve ? 'VERIFIED' : 'REJECTED' },
    });
  }

  listPendingVerification() {
    return this.prisma.volunteerProfile.findMany({ where: { verificationStatus: 'PENDING' } });
  }
}

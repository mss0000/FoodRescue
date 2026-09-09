// Manages the single CentralNGO row + its staff roster (NgoStaffProfile).
// Donation verification itself lives in donations.module.ts (FR4); this module is for
// NGO identity + who's allowed to act on its behalf.
import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AddStaffDto } from './dto/add-staff.dto';

const CENTRAL_NGO_ID = 'seed-central-ngo'; // TODO: replace with a real "get the one NGO" lookup

@Injectable()
export class NgoService {
  constructor(private prisma: PrismaService) {}

  getProfile() {
    return this.prisma.centralNGO.findUnique({
      where: { id: CENTRAL_NGO_ID },
      include: { staff: true },
    });
  }

  async addStaff(dto: AddStaffDto) {
    const existing = await this.prisma.ngoStaffProfile.findUnique({ where: { userId: dto.userId } });
    if (existing) throw new ConflictException('User is already NGO staff');

    return this.prisma.ngoStaffProfile.create({
      data: { userId: dto.userId, ngoId: CENTRAL_NGO_ID, department: dto.department },
    });
  }

  async removeStaff(userId: string) {
    const staff = await this.prisma.ngoStaffProfile.findUnique({ where: { userId } });
    if (!staff) throw new NotFoundException('Staff profile not found');
    return this.prisma.ngoStaffProfile.delete({ where: { userId } });
  }

  // TODO: platform-admin-facing "verify this NGO account" flow (SRS section 2, Platform
  // Administrator capability) once multi-tenant NGO support is ever needed — right now
  // there's exactly one NGO so this is mostly a formality.
}

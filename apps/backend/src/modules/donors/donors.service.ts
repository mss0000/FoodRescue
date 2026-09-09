// Manages DonorProfile — created right after auth.service.ts registers a DONOR user.
// TODO: call this from AuthService.register() instead of donor self-service, once the
// register flow is wired to create role profiles inline (see auth.service.ts TODO).
import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateDonorProfileDto } from './dto/create-donor-profile.dto';

@Injectable()
export class DonorsService {
  constructor(private prisma: PrismaService) {}

  async createProfile(userId: string, dto: CreateDonorProfileDto) {
    const existing = await this.prisma.donorProfile.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('Donor profile already exists for this user');

    return this.prisma.donorProfile.create({ data: { userId, donorType: dto.donorType } });
  }

  async getByUserId(userId: string) {
    const profile = await this.prisma.donorProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Donor profile not found');
    return profile;
  }

  // TODO: donation history / donor-level analytics (total donated, acceptance rate)
}

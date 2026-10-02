import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private prisma: PrismaService) {}

  findByEmailOrPhone(identifier: string) {
    return this.prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { phone: identifier }] },
      include: {
        donorProfile: true,
        organisation: true,
        volunteerProfile: true,
        ngoStaffProfile: true,
        publicUserProfile: true,
      },
    });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        donorProfile: true,
        organisation: true,
        volunteerProfile: true,
        ngoStaffProfile: true,
        publicUserProfile: true,
      },
    });
  }

  findFirstByRole(role: string) {
    return this.prisma.user.findFirst({
      where: { role },
      include: {
        donorProfile: true,
        organisation: true,
        volunteerProfile: true,
        ngoStaffProfile: true,
        publicUserProfile: true,
      },
    });
  }

  createUser(data: { name: string; email: string; phone?: string; passwordHash: string; role: string }) {
    return this.prisma.user.create({ data });
  }

  getCentralNgo() {
    return this.prisma.centralNGO.findFirst();
  }
}

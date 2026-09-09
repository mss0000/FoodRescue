// Keeps raw Prisma calls out of auth.service.ts so the service can stay focused on
// hashing/JWT/business rules.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthRepository {
  constructor(private prisma: PrismaService) {}

  findByEmailOrPhone(identifier: string) {
    return this.prisma.user.findFirst({ where: { OR: [{ email: identifier }, { phone: identifier }] } });
  }

  createUser(data: { name: string; email: string; phone: string; passwordHash: string; role: UserRole }) {
    return this.prisma.user.create({ data });
  }
}

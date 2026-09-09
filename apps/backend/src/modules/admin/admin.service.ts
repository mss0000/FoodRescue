// Platform Administrator capabilities (SRS section 2).
// TODO: verify NGO/volunteer accounts, handle complaints, manage platform config.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  listUsers() {
    return this.prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, createdAt: true } });
  }
}

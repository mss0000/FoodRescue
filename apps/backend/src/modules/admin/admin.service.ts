import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  listUsers(role?: string) {
    return this.prisma.user.findMany({
      where: role ? { role } : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateUserStatus(id: string, status: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { status },
    });
    return user;
  }

  async listVerifications() {
    const [pendingOrgs, pendingVolunteers] = await Promise.all([
      this.prisma.registeredOrganisation.findMany({
        where: { verificationStatus: 'PENDING' },
        include: { user: true },
      }),
      this.prisma.volunteerProfile.findMany({
        where: { verificationStatus: 'PENDING' },
        include: { user: true },
      }),
    ]);
    return { pendingOrgs, pendingVolunteers };
  }

  listComplaints() {
    return this.prisma.complaint.findMany({
      include: {
        reporter: { select: { name: true, email: true } },
        targetUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateComplaint(id: string, status: string, adminNotes?: string) {
    return this.prisma.complaint.update({
      where: { id },
      data: { status, adminNotes },
    });
  }

  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      take: 50,
      include: { user: { select: { name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UserRole } from '../../common/enums';
import { ADMIN_ASSIGNABLE_USER_STATUSES } from './dto/update-user-status.dto';

// The acting administrator, as attached by JwtStrategy.validate().
export interface AdminActor {
  id?: string;
  userId?: string;
  role?: string;
}

// Admin mutations must never hand back passwordHash (or any profile relation).
const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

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

  /**
   * Activate / suspend an account.
   *
   * Suspension is effectively irreversible from the suspended user's side: JwtStrategy
   * rejects any non-ACTIVE account with "Account is unavailable", and only a
   * PLATFORM_ADMIN can change a status. Two guards keep that from locking the platform
   * out entirely:
   *   1. an administrator cannot suspend their own account;
   *   2. the last remaining active administrator cannot be suspended.
   */
  async updateUserStatus(id: string, status: string, actor?: AdminActor) {
    if (!ADMIN_ASSIGNABLE_USER_STATUSES.includes(status)) {
      throw new BadRequestException(
        `Unsupported status "${status}". Allowed: ${ADMIN_ASSIGNABLE_USER_STATUSES.join(', ')}`,
      );
    }

    const target = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
    if (!target) throw new NotFoundException('User not found');

    // Already in the requested state — nothing to do (and nothing to warn about).
    if (target.status === status) return target;

    if (status === 'SUSPENDED') {
      const actorId = actor?.id ?? actor?.userId;
      if (actorId && target.id === actorId) {
        throw new ForbiddenException(
          'You cannot suspend your own account: your session would be rejected immediately and you would have no way to restore access.',
        );
      }

      if (target.role === UserRole.PLATFORM_ADMIN) {
        const activeAdmins = await this.prisma.user.count({
          where: { role: UserRole.PLATFORM_ADMIN, status: 'ACTIVE' },
        });
        if (activeAdmins <= 1) {
          throw new ForbiddenException(
            'Cannot suspend the last active platform administrator: nobody would be left who can reactivate any account.',
          );
        }
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { status },
      select: SAFE_USER_SELECT,
    });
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

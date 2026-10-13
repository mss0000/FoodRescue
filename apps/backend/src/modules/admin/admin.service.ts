import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { UserRole } from '../../common/enums';
import { ADMIN_ASSIGNABLE_USER_STATUSES } from './dto/update-user-status.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';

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

const ADMIN_USER_SELECT = {
  ...SAFE_USER_SELECT,
  donorProfile: {
    select: {
      organizationName: true,
      donorType: true,
      address: true,
      contactPerson: true,
    },
  },
  organisation: {
    select: {
      id: true,
      name: true,
      orgType: true,
      contactPerson: true,
      phone: true,
      address: true,
      licenseInfo: true,
      capacity: true,
      verificationStatus: true,
      createdAt: true,
    },
  },
  volunteerProfile: {
    select: {
      id: true,
      identificationInfo: true,
      hasVehicle: true,
      vehicleType: true,
      vehicleCapacity: true,
      verificationStatus: true,
      isAvailable: true,
    },
  },
  publicUserProfile: {
    select: {
      address: true,
    },
  },
  ngoStaffProfile: {
    select: {
      department: true,
      ngo: { select: { name: true, email: true, phone: true, address: true } },
    },
  },
};

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async listPasswordResetRequests() {
    await this.prisma.passwordResetRequest.updateMany({
      where: { status: 'ISSUED', expiresAt: { lte: new Date() } },
      data: { status: 'EXPIRED', tokenHash: null },
    });
    return this.prisma.passwordResetRequest.findMany({
      where: { status: { in: ['PENDING', 'ISSUED'] } },
      select: {
        id: true,
        status: true,
        createdAt: true,
        issuedAt: true,
        expiresAt: true,
        user: { select: { id: true, name: true, email: true, role: true, status: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async issuePasswordResetCode(requestId: string, identityVerified: boolean, actor?: AdminActor) {
    if (!identityVerified) {
      throw new BadRequestException('Verify the public user identity before issuing a reset code.');
    }
    const request = await this.prisma.passwordResetRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        userId: true,
        status: true,
        expiresAt: true,
        user: { select: { role: true, status: true } },
      },
    });
    if (!request) throw new NotFoundException('Password reset request not found');
    if (request.user.role !== UserRole.PUBLIC_USER) {
      throw new BadRequestException('Password reset requests are only available for public user accounts.');
    }
    if (request.user.status !== 'ACTIVE') {
      throw new BadRequestException('This account is not active and cannot reset its password.');
    }
    if (request.status === 'ISSUED' && request.expiresAt && request.expiresAt > new Date()) {
      throw new ConflictException('A reset code has already been issued and has not expired.');
    }
    if (!['PENDING', 'EXPIRED', 'ISSUED'].includes(request.status)) {
      throw new ConflictException('This password reset request is no longer open.');
    }

    const code = randomBytes(32).toString('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
    const actorId = actor?.id ?? actor?.userId;

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetRequest.update({
        where: { id: request.id },
        data: {
          status: 'ISSUED',
          tokenHash: createHash('sha256').update(code).digest('hex'),
          issuedAt: now,
          expiresAt,
          completedAt: null,
        },
      });
      await this.recordAdminAction(
        tx,
        actorId,
        'PASSWORD_RESET_CODE_ISSUED',
        'PasswordResetRequest',
        request.id,
        `One-time reset code issued after admin identity verification for public user ${request.userId}; expires at ${expiresAt.toISOString()}.`,
      );
    });

    return { requestId: request.id, code, expiresAt };
  }

  listUsers(role?: string) {
    return this.prisma.user.findMany({
      where: role ? { role } : undefined,
      select: ADMIN_USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async listUserActivity(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new NotFoundException('User not found');

    const auditLogs = await this.prisma.auditLog.findMany({
      where: { OR: [{ userId: id }, { entityId: id }] },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });
    const activity = auditLogs.map((entry) => ({
      id: entry.id,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      details: entry.details,
      createdAt: entry.createdAt,
    }));

    if (user.role === UserRole.DONOR) {
      const profile = await this.prisma.donorProfile.findUnique({
        where: { userId: id },
        select: { donations: { select: { id: true, foodName: true, status: true, createdAt: true, updatedAt: true } } },
      });
      activity.push(...(profile?.donations || []).map((entry) => ({
        id: entry.id,
        action: `Donation: ${entry.foodName}`,
        entity: 'Donation',
        entityId: entry.id,
        details: `Status: ${entry.status}`,
        createdAt: entry.updatedAt,
      })));
    } else if (user.role === UserRole.REGISTERED_ORGANISATION) {
      const profile = await this.prisma.registeredOrganisation.findUnique({
        where: { userId: id },
        select: {
          foodRequests: { select: { id: true, status: true, quantity: true, unit: true, createdAt: true } },
          allocations: { select: { id: true, status: true, quantity: true, unit: true, createdAt: true } },
          deliveries: { select: { id: true, status: true, createdAt: true, completedAt: true } },
          distributions: { select: { id: true, quantityDistributed: true, createdAt: true } },
        },
      });
      activity.push(
        ...(profile?.foodRequests || []).map((entry) => ({
          id: entry.id,
          action: 'Food request',
          entity: 'FoodRequest',
          entityId: entry.id,
          details: `${entry.quantity} ${entry.unit} · ${entry.status}`,
          createdAt: entry.createdAt,
        })),
        ...(profile?.allocations || []).map((entry) => ({
          id: entry.id,
          action: 'Food allocation',
          entity: 'FoodAllocation',
          entityId: entry.id,
          details: `${entry.quantity} ${entry.unit} · ${entry.status}`,
          createdAt: entry.createdAt,
        })),
        ...(profile?.deliveries || []).map((entry) => ({
          id: entry.id,
          action: 'Delivery',
          entity: 'Delivery',
          entityId: entry.id,
          details: `Status: ${entry.status}`,
          createdAt: entry.completedAt || entry.createdAt,
        })),
        ...(profile?.distributions || []).map((entry) => ({
          id: entry.id,
          action: 'Food distribution recorded',
          entity: 'DistributionRecord',
          entityId: entry.id,
          details: `Quantity distributed: ${entry.quantityDistributed}`,
          createdAt: entry.createdAt,
        })),
      );
    } else if (user.role === UserRole.VOLUNTEER) {
      const profile = await this.prisma.volunteerProfile.findUnique({
        where: { userId: id },
        select: {
          assignments: {
            select: {
              id: true,
              status: true,
              assignedAt: true,
              delivery: { select: { id: true, status: true } },
            },
          },
        },
      });
      activity.push(...(profile?.assignments || []).map((entry) => ({
        id: entry.id,
        action: 'Delivery assignment',
        entity: 'Delivery',
        entityId: entry.delivery.id,
        details: `Assignment: ${entry.status} · Delivery: ${entry.delivery.status}`,
        createdAt: entry.assignedAt,
      })));
    } else if (user.role === UserRole.PUBLIC_USER) {
      const profile = await this.prisma.publicUserProfile.findUnique({
        where: { userId: id },
        select: {
          claims: { select: { id: true, status: true, quantity: true, mode: true, reservedAt: true, pickedUpAt: true } },
        },
      });
      activity.push(...(profile?.claims || []).map((entry) => ({
        id: entry.id,
        action: 'Marketplace claim',
        entity: 'PublicClaim',
        entityId: entry.id,
        details: `${entry.quantity} ${entry.mode} · ${entry.status}`,
        createdAt: entry.pickedUpAt || entry.reservedAt,
      })));
    }

    return activity.sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime()).slice(0, 100);
  }

  async updateUser(id: string, changes: UpdateAdminUserDto, actor?: AdminActor) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const editableProfileFields: Record<string, string[]> = {
      [UserRole.DONOR]: ['donorOrganizationName', 'donorType', 'donorAddress', 'donorContactPerson'],
      [UserRole.REGISTERED_ORGANISATION]: [
        'organisationName',
        'organisationType',
        'organisationContactPerson',
        'organisationPhone',
        'organisationAddress',
        'organisationLicenseInfo',
        'organisationCapacity',
      ],
      [UserRole.VOLUNTEER]: [
        'volunteerIdentificationInfo',
        'volunteerHasVehicle',
        'volunteerVehicleType',
        'volunteerVehicleCapacity',
        'volunteerIsAvailable',
      ],
      [UserRole.PUBLIC_USER]: ['publicAddress'],
      [UserRole.CENTRAL_NGO]: ['ngoDepartment'],
      [UserRole.PLATFORM_ADMIN]: [],
    };
    const accountFields = ['name', 'email', 'phone'];
    const invalidFields = Object.keys(changes).filter(
      (field) => !accountFields.includes(field) && !editableProfileFields[user.role]?.includes(field),
    );
    if (invalidFields.length > 0) {
      throw new BadRequestException(`These fields cannot be edited for this account: ${invalidFields.join(', ')}`);
    }
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Provide at least one account or stakeholder profile field to update.');
    }

    const userData: Prisma.UserUpdateInput = {};
    if (changes.name !== undefined) userData.name = changes.name;
    if (changes.email !== undefined) userData.email = changes.email.trim().toLowerCase();
    if (changes.phone !== undefined) userData.phone = changes.phone;

    const actorId = actor?.id ?? actor?.userId;
    try {
      return await this.prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id }, data: userData });
      }

      switch (user.role) {
        case UserRole.DONOR: {
          const data: Prisma.DonorProfileUpdateInput = {};
          if (changes.donorOrganizationName !== undefined) data.organizationName = changes.donorOrganizationName;
          if (changes.donorType !== undefined) data.donorType = changes.donorType;
          if (changes.donorAddress !== undefined) data.address = changes.donorAddress;
          if (changes.donorContactPerson !== undefined) data.contactPerson = changes.donorContactPerson;
          if (Object.keys(data).length > 0) await tx.donorProfile.update({ where: { userId: id }, data });
          break;
        }
        case UserRole.REGISTERED_ORGANISATION: {
          const data: Prisma.RegisteredOrganisationUpdateInput = {};
          if (changes.organisationName !== undefined) data.name = changes.organisationName;
          if (changes.organisationType !== undefined) data.orgType = changes.organisationType;
          if (changes.organisationContactPerson !== undefined) data.contactPerson = changes.organisationContactPerson;
          if (changes.organisationPhone !== undefined) data.phone = changes.organisationPhone;
          if (changes.organisationAddress !== undefined) data.address = changes.organisationAddress;
          if (changes.organisationLicenseInfo !== undefined) data.licenseInfo = changes.organisationLicenseInfo;
          if (changes.organisationCapacity !== undefined) data.capacity = changes.organisationCapacity;
          if (Object.keys(data).length > 0) await tx.registeredOrganisation.update({ where: { userId: id }, data });
          break;
        }
        case UserRole.VOLUNTEER: {
          const data: Prisma.VolunteerProfileUpdateInput = {};
          if (changes.volunteerIdentificationInfo !== undefined) data.identificationInfo = changes.volunteerIdentificationInfo;
          if (changes.volunteerHasVehicle !== undefined) data.hasVehicle = changes.volunteerHasVehicle;
          if (changes.volunteerVehicleType !== undefined) data.vehicleType = changes.volunteerVehicleType;
          if (changes.volunteerVehicleCapacity !== undefined) data.vehicleCapacity = changes.volunteerVehicleCapacity;
          if (changes.volunteerIsAvailable !== undefined) data.isAvailable = changes.volunteerIsAvailable;
          if (Object.keys(data).length > 0) await tx.volunteerProfile.update({ where: { userId: id }, data });
          break;
        }
        case UserRole.PUBLIC_USER: {
          if (changes.publicAddress !== undefined) {
            await tx.publicUserProfile.update({
              where: { userId: id },
              data: { address: changes.publicAddress },
            });
          }
          break;
        }
        case UserRole.CENTRAL_NGO: {
          if (changes.ngoDepartment !== undefined) {
            await tx.ngoStaffProfile.update({
              where: { userId: id },
              data: { department: changes.ngoDepartment },
            });
          }
          break;
        }
      }

      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: 'ADMIN_USER_UPDATED',
          entity: 'User',
          entityId: id,
          details: `Updated fields: ${Object.keys(changes).join(', ')}`,
        },
      });
      return tx.user.findUniqueOrThrow({ where: { id }, select: ADMIN_USER_SELECT });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That email address or phone number is already in use.');
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new ConflictException('This account does not have the profile record required for that update.');
      }
      throw error;
    }
  }

  async updateUserVerification(id: string, status: string, actor?: AdminActor) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const actorId = actor?.id ?? actor?.userId;

    if (user.role === UserRole.REGISTERED_ORGANISATION) {
      if (!['APPROVED', 'REJECTED', 'SUSPENDED'].includes(status)) {
        throw new BadRequestException('Organisation verification status must be APPROVED, REJECTED, or SUSPENDED');
      }
      return this.prisma.$transaction(async (tx) => {
        const profile = await tx.registeredOrganisation.update({
          where: { userId: id },
          data: { verificationStatus: status },
        });
        await tx.notification.create({
          data: {
            userId: id,
            title: status === 'APPROVED' ? 'Organisation Verified!' : `Organisation Verification: ${status}`,
            message: `Your organisation verification status was updated to: ${status}`,
            type: 'GENERAL',
          },
        });
        await this.recordAdminAction(
          tx,
          actorId,
          'ADMIN_ORGANISATION_VERIFIED',
          'RegisteredOrganisation',
          id,
          `${status} (profile ${profile.id})`,
        );
        return profile;
      });
    }

    if (user.role === UserRole.VOLUNTEER) {
      if (!['VERIFIED', 'REJECTED', 'PENDING'].includes(status)) {
        throw new BadRequestException('Volunteer verification status must be VERIFIED, REJECTED, or PENDING');
      }
      return this.prisma.$transaction(async (tx) => {
        const profile = await tx.volunteerProfile.update({
          where: { userId: id },
          data: { verificationStatus: status },
        });
        await tx.notification.create({
          data: {
            userId: id,
            title: status === 'VERIFIED' ? 'Volunteer Application Approved!' : 'Volunteer Application Status',
            message: `Your volunteer verification status was updated to: ${status}`,
            type: 'GENERAL',
          },
        });
        await this.recordAdminAction(
          tx,
          actorId,
          'ADMIN_VOLUNTEER_VERIFIED',
          'VolunteerProfile',
          id,
          `${status} (profile ${profile.id})`,
        );
        return profile;
      });
    }

    throw new BadRequestException('Only organisation and volunteer accounts have verification statuses');
  }

  async deleteUser(id: string, actor?: AdminActor) {
    const target = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
    if (!target) throw new NotFoundException('User not found');

    const actorId = actor?.id ?? actor?.userId;
    if (actorId && target.id === actorId) {
      throw new ForbiddenException('You cannot delete your own administrator account.');
    }

    if (target.role === UserRole.PLATFORM_ADMIN) {
      const adminCount = await this.prisma.user.count({ where: { role: UserRole.PLATFORM_ADMIN } });
      if (adminCount <= 1) {
        throw new ForbiddenException('Cannot delete the last platform administrator.');
      }
      if (target.status === 'ACTIVE') {
        const activeAdmins = await this.prisma.user.count({
          where: { role: UserRole.PLATFORM_ADMIN, status: 'ACTIVE' },
        });
        if (activeAdmins <= 1) {
          throw new ForbiddenException('Cannot delete the last active platform administrator.');
        }
      }
    }

    const complaints = await this.prisma.complaint.count({ where: { reporterId: id } });
    if (complaints > 0) {
      throw new ConflictException('This account has complaint reports that must be retained; suspend it instead of deleting it.');
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        await this.recordAdminAction(tx, actorId, 'ADMIN_USER_DELETED', 'User', id, `${target.role}: ${target.email}`);
        await tx.user.delete({ where: { id } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2014'].includes(error.code)) {
        throw new ConflictException(
          'This account has related rescue or delivery records that must be retained; suspend it instead of deleting it.',
        );
      }
      throw error;
    }
    return { id, deleted: true };
  }

  private recordAdminAction(
    tx: Prisma.TransactionClient,
    actorId: string | undefined,
    action: string,
    entity: string,
    entityId: string,
    details: string,
  ) {
    return tx.auditLog.create({
      data: { userId: actorId, action, entity, entityId, details },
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

    const actorId = actor?.id ?? actor?.userId;
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { status },
        select: SAFE_USER_SELECT,
      });
      await this.recordAdminAction(tx, actorId, 'ADMIN_USER_STATUS_UPDATED', 'User', id, status);
      return updated;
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

  listAuditLogs(userId?: string) {
    return this.prisma.auditLog.findMany({
      where: userId ? { userId } : undefined,
      take: userId ? 100 : 50,
      include: { user: { select: { name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}

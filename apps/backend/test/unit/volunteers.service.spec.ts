import { ForbiddenException } from '@nestjs/common';
import { VolunteersService } from '../../src/modules/volunteers/volunteers.service';

describe('VolunteersService', () => {
  it('does not enable availability for a pending applicant', async () => {
    const prisma = {
      volunteerProfile: {
        findFirst: jest.fn().mockResolvedValue({ id: 'profile-1', verificationStatus: 'PENDING' }),
        update: jest.fn(),
      },
    };
    const service = new VolunteersService(prisma as any);

    await expect(service.setAvailability('user-1', true)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.volunteerProfile.update).not.toHaveBeenCalled();
  });

  it('writes an audit record when the NGO approves an application', async () => {
    const approvedProfile = {
      id: 'profile-1',
      verificationStatus: 'VERIFIED',
      isAvailable: false,
      user: { id: 'volunteer-1', name: 'Volunteer', email: 'volunteer@example.com', phone: '555-0100' },
    };
    const tx = {
      volunteerProfile: { update: jest.fn().mockResolvedValue(approvedProfile) },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'audit-1' }) },
    };
    const prisma = {
      volunteerProfile: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'profile-1',
          userId: 'volunteer-1',
          verificationStatus: 'PENDING',
        }),
      },
      $transaction: jest.fn(async (callback: (transaction: typeof tx) => unknown) => callback(tx)),
      notification: { create: jest.fn().mockResolvedValue({ id: 'notification-1' }) },
    };
    const service = new VolunteersService(prisma as any);

    await service.verify('profile-1', true, 'ngo-user-1');

    expect(tx.volunteerProfile.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { verificationStatus: 'VERIFIED', isAvailable: false },
    }));
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'ngo-user-1',
        action: 'VOLUNTEER_APPLICATION_APPROVED',
        entity: 'VolunteerProfile',
        entityId: 'profile-1',
      }),
    });
    expect(prisma.notification.create).toHaveBeenCalled();
  });
});

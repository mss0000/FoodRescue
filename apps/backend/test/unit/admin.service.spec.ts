import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AdminService } from '../../src/modules/admin/admin.service';

const donor = { id: 'u-donor', name: 'Dana Donor', email: 'dana@example.com', role: 'DONOR', status: 'ACTIVE' };
const otherAdmin = { id: 'u-admin-2', name: 'Second Admin', email: 'admin2@example.com', role: 'PLATFORM_ADMIN', status: 'ACTIVE' };

function makeService(opts: {
  target?: any;
  activeAdmins?: number;
  admins?: number;
  complaints?: number;
  resetRequest?: any;
} = {}) {
  const prisma: any = {
    user: {
      findUnique: jest.fn().mockResolvedValue(opts.target === undefined ? donor : opts.target),
      count: jest.fn().mockImplementation(({ where }: any) =>
        Promise.resolve(where?.status === 'ACTIVE' ? opts.activeAdmins ?? 2 : opts.admins ?? 2),
      ),
      update: jest.fn().mockImplementation(({ data }: any) =>
        Promise.resolve({ id: 'u-donor', status: data.status }),
      ),
      delete: jest.fn().mockResolvedValue({ id: 'u-donor' }),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    },
    complaint: {
      count: jest.fn().mockResolvedValue(opts.complaints ?? 0),
    },
    passwordResetRequest: {
      findUnique: jest.fn().mockResolvedValue(opts.resetRequest ?? {
        id: 'reset-1',
        userId: 'u-public',
        status: 'PENDING',
        expiresAt: null,
        user: { role: 'PUBLIC_USER', status: 'ACTIVE' },
      }),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({ id: 'reset-1' }),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    $transaction: jest.fn().mockImplementation((callback: (tx: any) => Promise<unknown>) => callback(prisma)),
  };

  const service = new AdminService(prisma);
  return { service, prisma };
}

describe('AdminService.updateUserStatus', () => {
  it('rejects an unsupported status without touching the database', async () => {
    const { service, prisma } = makeService();

    await expect(service.updateUserStatus('u-donor', 'DELETED')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  describe('AdminService.deleteUser', () => {
    it('does not allow an administrator to delete their own account', async () => {
      const { service, prisma } = makeService({
        target: { ...otherAdmin, id: 'u-admin-1' },
      });

      await expect(service.deleteUser('u-admin-1', { id: 'u-admin-1' })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('does not allow deleting the last administrator', async () => {
      const { service, prisma } = makeService({
        target: otherAdmin,
        admins: 1,
      });

      await expect(service.deleteUser('u-admin-2', { id: 'u-admin-1' })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('preserves complaint reports by refusing account deletion', async () => {
      const { service, prisma } = makeService({ complaints: 1 });

      await expect(service.deleteUser('u-donor', { id: 'u-admin-1' })).rejects.toThrow(
        'complaint reports that must be retained',
      );
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('deletes an account with no protected related records and records the admin action', async () => {
      const { service, prisma } = makeService();

      await expect(service.deleteUser('u-donor', { id: 'u-admin-1' })).resolves.toEqual({
        id: 'u-donor',
        deleted: true,
      });
      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u-donor' } });
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'ADMIN_USER_DELETED',
          entityId: 'u-donor',
        }),
      });
    });

    describe('AdminService stakeholder management validation', () => {
      it('rejects profile fields that do not belong to the target role', async () => {
        const { service, prisma } = makeService();

        await expect(
          service.updateUser('u-donor', { publicAddress: '1 Example Road' }),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(prisma.$transaction).not.toHaveBeenCalled();
      });

      describe('AdminService.issuePasswordResetCode', () => {
        it('issues an expiring code, stores only its hash, and does not log the code', async () => {
          const { service, prisma } = makeService();

          const result = await service.issuePasswordResetCode('reset-1', true, { id: 'u-admin-1' });

          expect(result.code).toMatch(/^[a-f0-9]{64}$/);
          expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
          const storedCode = prisma.passwordResetRequest.update.mock.calls[0][0].data.tokenHash;
          expect(storedCode).toHaveLength(64);
          expect(storedCode).not.toBe(result.code);
          const auditDetails = prisma.auditLog.create.mock.calls[0][0].data.details;
          expect(auditDetails).not.toContain(result.code);
          expect(auditDetails).toContain('expires at');
        });

        it('refuses to issue reset codes for non-public account types', async () => {
          const { service, prisma } = makeService({
            resetRequest: {
              id: 'reset-1',
              userId: 'u-donor',
              status: 'PENDING',
              user: { role: 'DONOR', status: 'ACTIVE' },
            },
          });

          await expect(service.issuePasswordResetCode('reset-1', true, { id: 'u-admin-1' })).rejects.toBeInstanceOf(
            BadRequestException,
          );
          expect(prisma.passwordResetRequest.update).not.toHaveBeenCalled();
        });

        it('requires identity verification before code issuance', async () => {
          const { service, prisma } = makeService();

          await expect(service.issuePasswordResetCode('reset-1', false, { id: 'u-admin-1' })).rejects.toBeInstanceOf(
            BadRequestException,
          );
          expect(prisma.passwordResetRequest.findUnique).not.toHaveBeenCalled();
        });
      });

      it('rejects verification updates for accounts without a verification profile', async () => {
        const { service, prisma } = makeService();

        await expect(
          service.updateUserVerification('u-donor', 'APPROVED', { id: 'u-admin-1' }),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(prisma.$transaction).not.toHaveBeenCalled();
      });
    });
  });

  it('returns 404 for an unknown user', async () => {
    const { service, prisma } = makeService({ target: null });

    await expect(service.updateUserStatus('missing', 'SUSPENDED')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('suspends another user', async () => {
    const { service, prisma } = makeService();

    const updated = await service.updateUserStatus('u-donor', 'SUSPENDED', { id: 'u-admin-1' });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u-donor' },
      data: { status: 'SUSPENDED' },
      select: expect.objectContaining({ id: true, status: true }),
    });
    expect(updated.status).toBe('SUSPENDED');
  });

  it('never exposes passwordHash in the response select', async () => {
    const { service, prisma } = makeService();

    await service.updateUserStatus('u-donor', 'SUSPENDED', { id: 'u-admin-1' });

    const { select } = prisma.user.update.mock.calls[0][0];
    expect(select).not.toHaveProperty('passwordHash');
  });

  it('refuses to let an administrator suspend their own account', async () => {
    const { service, prisma } = makeService({
      target: { id: 'u-admin-1', name: 'Admin', email: 'admin@example.com', role: 'PLATFORM_ADMIN', status: 'ACTIVE' },
    });

    await expect(
      service.updateUserStatus('u-admin-1', 'SUSPENDED', { id: 'u-admin-1', role: 'PLATFORM_ADMIN' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('refuses to suspend the last active platform administrator', async () => {
    const { service, prisma } = makeService({ target: otherAdmin, activeAdmins: 1 });

    await expect(
      service.updateUserStatus('u-admin-2', 'SUSPENDED', { id: 'u-admin-1', role: 'PLATFORM_ADMIN' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('allows suspending an administrator while another active admin remains', async () => {
    const { service, prisma } = makeService({ target: otherAdmin, activeAdmins: 2 });

    await service.updateUserStatus('u-admin-2', 'SUSPENDED', { id: 'u-admin-1', role: 'PLATFORM_ADMIN' });

    expect(prisma.user.update).toHaveBeenCalled();
  });

  it('reactivates a suspended account without any admin-count check', async () => {
    const { service, prisma } = makeService({
      target: { ...otherAdmin, status: 'SUSPENDED' },
      activeAdmins: 0,
    });

    await service.updateUserStatus('u-admin-2', 'ACTIVE', { id: 'u-admin-1', role: 'PLATFORM_ADMIN' });

    expect(prisma.user.count).not.toHaveBeenCalled();
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u-admin-2' },
      data: { status: 'ACTIVE' },
      select: expect.anything(),
    });
  });

  it('is a no-op when the user already has the requested status', async () => {
    const { service, prisma } = makeService({ target: { ...donor, status: 'SUSPENDED' } });

    const result = await service.updateUserStatus('u-donor', 'SUSPENDED', { id: 'u-admin-1' });

    expect(result.status).toBe('SUSPENDED');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
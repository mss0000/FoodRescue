import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AdminService } from '../../src/modules/admin/admin.service';

const donor = { id: 'u-donor', name: 'Dana Donor', email: 'dana@example.com', role: 'DONOR', status: 'ACTIVE' };
const otherAdmin = { id: 'u-admin-2', name: 'Second Admin', email: 'admin2@example.com', role: 'PLATFORM_ADMIN', status: 'ACTIVE' };

function makeService(opts: { target?: any; activeAdmins?: number } = {}) {
  const prisma: any = {
    user: {
      findUnique: jest.fn().mockResolvedValue(opts.target === undefined ? donor : opts.target),
      count: jest.fn().mockResolvedValue(opts.activeAdmins ?? 2),
      update: jest.fn().mockImplementation(({ data }: any) =>
        Promise.resolve({ id: 'u-donor', status: data.status }),
      ),
    },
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
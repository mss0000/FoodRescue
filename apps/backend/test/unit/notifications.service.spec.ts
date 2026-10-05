import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../../src/modules/notifications/notifications.service';

function makeService() {
  const prisma = {
    notification: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const gateway = { pushToUser: jest.fn() };
  const service = new NotificationsService(prisma as any, gateway as any);
  return { service, prisma, gateway };
}

describe('NotificationsService', () => {
  describe('notify()', () => {
    it('persists the notification then pushes it over the gateway', async () => {
      const { service, prisma, gateway } = makeService();
      const created = { id: 'n-1', userId: 'u-1', title: 'Donation Accepted' };
      prisma.notification.create.mockResolvedValue(created);

      const result = await service.notify('u-1', 'DONATION_ACCEPTED', 'msg', 'Donation Accepted');

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: { userId: 'u-1', type: 'DONATION_ACCEPTED', message: 'msg', title: 'Donation Accepted', link: undefined },
      });
      expect(gateway.pushToUser).toHaveBeenCalledWith('u-1', created);
      expect(result).toEqual(created);
    });

    it('still persists the notification when the gateway push throws', async () => {
      const { service, prisma, gateway } = makeService();
      prisma.notification.create.mockResolvedValue({ id: 'n-1' });
      gateway.pushToUser.mockImplementation(() => {
        throw new Error('socket gone');
      });

      await expect(service.notify('u-1', 'GENERAL', 'msg')).resolves.toEqual({ id: 'n-1' });
    });

    it('skips the gateway entirely when none is wired (@Optional)', async () => {
      const prisma = { notification: { create: jest.fn().mockResolvedValue({ id: 'n-2' }) } };
      const service = new NotificationsService(prisma as any);

      await expect(service.notify('u-1', 'GENERAL', 'msg')).resolves.toEqual({ id: 'n-2' });
    });
  });

  describe('notifyMany()', () => {
    it('fans one event out to every recipient, each with its own row', async () => {
      const { service, prisma, gateway } = makeService();
      prisma.notification.create.mockImplementation(async ({ data }: any) => ({ id: `n-${data.userId}` }));

      const result = await service.notifyMany(
        ['u-1', 'u-2', 'u-3'],
        'PUBLIC_LISTING_AVAILABLE',
        'New surplus food',
        'New Surplus Food Available',
      );

      expect(result).toEqual({ count: 3 });
      expect(prisma.notification.create).toHaveBeenCalledTimes(3);
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'u-2',
          type: 'PUBLIC_LISTING_AVAILABLE',
          message: 'New surplus food',
          title: 'New Surplus Food Available',
          link: undefined,
        },
      });
      // The realtime push must still fire per recipient.
      expect(gateway.pushToUser).toHaveBeenCalledTimes(3);
    });

    it('de-duplicates recipients so nobody is notified twice', async () => {
      const { service, prisma } = makeService();
      prisma.notification.create.mockResolvedValue({ id: 'n-1' });

      const result = await service.notifyMany(['u-1', 'u-1', 'u-2'], 'GENERAL', 'msg');

      expect(result).toEqual({ count: 2 });
      expect(prisma.notification.create).toHaveBeenCalledTimes(2);
    });

    it('does nothing when there are no recipients (no query, no empty row)', async () => {
      const { service, prisma } = makeService();

      await expect(service.notifyMany([], 'GENERAL', 'msg')).resolves.toEqual({ count: 0 });
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });

    it('ignores blank ids rather than writing an orphan notification', async () => {
      const { service, prisma } = makeService();
      prisma.notification.create.mockResolvedValue({ id: 'n-1' });

      await expect(service.notifyMany(['', 'u-1', undefined as any], 'GENERAL', 'msg')).resolves.toEqual({
        count: 1,
      });
    });

    it('keeps sending after one recipient fails so the broadcast is not aborted', async () => {
      const { service, prisma } = makeService();
      prisma.notification.create
        .mockRejectedValueOnce(new Error('FK constraint'))
        .mockResolvedValue({ id: 'n-2' });

      await expect(service.notifyMany(['bad', 'good'], 'GENERAL', 'msg')).resolves.toEqual({ count: 1 });
      expect(prisma.notification.create).toHaveBeenCalledTimes(2);
    });
  });

  describe('listForUser()', () => {
    it('scopes the query to the requesting user', async () => {
      const { service, prisma } = makeService();

      await service.listForUser('u-1');

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'u-1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('returns an empty array (no cross-tenant leak) when no userId is supplied', async () => {
      // Audit fix: previously fell back to the 20 most recent notifications of
      // ALL users, leaking other tenants' data.
      const { service, prisma } = makeService();

      const result = await service.listForUser(undefined);

      expect(result).toEqual([]);
      expect(prisma.notification.findMany).not.toHaveBeenCalled();
    });
  });

  describe('markRead() / markAllRead()', () => {
    it('marks a single notification as read, scoped to its owner', async () => {
      const { service, prisma } = makeService();

      await service.markRead('n-1', 'u-1');

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: 'n-1', userId: 'u-1' },
        data: { isRead: true },
      });
    });

    it('throws NotFoundException when the notification is not owned by the caller (IDOR guard)', async () => {
      const { service, prisma } = makeService();
      prisma.notification.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.markRead('n-1', 'u-2')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('requires authentication before marking read', async () => {
      const { service } = makeService();

      await expect(service.markRead('n-1')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('scopes markAllRead to the given user', async () => {
      const { service, prisma } = makeService();

      await service.markAllRead('u-1');

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-1', isRead: false },
        data: { isRead: true },
      });
    });

    it('marks nothing (and never touches other users) without a userId', async () => {
      // Audit fix: previously marked EVERY user's notifications read globally.
      const { service, prisma } = makeService();

      const result = await service.markAllRead(undefined);

      expect(result).toEqual({ count: 0 });
      expect(prisma.notification.updateMany).not.toHaveBeenCalled();
    });
  });
});

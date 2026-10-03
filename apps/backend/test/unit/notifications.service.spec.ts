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

  describe('listForUser()', () => {
    it('scopes the query to the requesting user', async () => {
      const { service, prisma } = makeService();

      await service.listForUser('u-1');

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'u-1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('KNOWN ISSUE: without a userId returns the 20 most recent notifications of ALL users', async () => {
      // Audit finding: this should never happen on an authenticated route, but the
      // controller comment claims an empty array — the implementation leaks instead.
      const { service, prisma } = makeService();

      await service.listForUser(undefined);

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        take: 20,
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('markRead() / markAllRead()', () => {
    it('marks a single notification as read', async () => {
      const { service, prisma } = makeService();

      await service.markRead('n-1');

      expect(prisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'n-1' },
        data: { isRead: true },
      });
    });

    it('scopes markAllRead to the given user', async () => {
      const { service, prisma } = makeService();

      await service.markAllRead('u-1');

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-1', isRead: false },
        data: { isRead: true },
      });
    });

    it('KNOWN ISSUE: markAllRead() without userId marks EVERY user notifications read', async () => {
      const { service, prisma } = makeService();

      await service.markAllRead(undefined);

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { isRead: false },
        data: { isRead: true },
      });
    });
  });
});

import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { NotificationGateway } from './notification.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    @Optional() private notificationGateway?: NotificationGateway,
  ) {}

  async notify(userId: string, type: string, message: string, title = 'Notification', link?: string) {
    const notification = await this.prisma.notification.create({
      data: { userId, type, message, title, link },
    });
    if (this.notificationGateway) {
      try {
        this.notificationGateway.pushToUser(userId, notification);
      } catch {}
    }
    return notification;
  }

  /**
   * Fan a single event out to many users at once (e.g. a newly published public
   * listing, which every signed-in actor has an interest in).
   *
   * Reuses notify() so the gateway push still happens per recipient. Each send is
   * isolated: one failed insert must not abort the broadcast or throw back into
   * the caller's transaction.
   */
  async notifyMany(
    userIds: string[],
    type: string,
    message: string,
    title = 'Notification',
    link?: string,
  ) {
    const targets = [...new Set((userIds || []).filter((id) => Boolean(id)))];
    if (targets.length === 0) return { count: 0 };

    const results = await Promise.all(
      targets.map((userId) =>
        this.notify(userId, type, message, title, link).catch(() => null),
      ),
    );

    return { count: results.filter(Boolean).length };
  }

  /**
   * Without a userId we must NOT fall back to returning every user's
   * notifications (that was a cross-tenant data leak).
   */
  listForUser(userId?: string) {
    if (!userId) return [];

    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Ownership-scoped read: a user may only mark their OWN notification as read.
   * Throws 404 (not 403) when the notification exists but belongs to someone
   * else, so ids cannot be probed.
   */
  async markRead(id: string, userId?: string) {
    if (!userId) throw new ForbiddenException('Authentication required');

    const result = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });

    if (result.count === 0) {
      throw new NotFoundException('Notification not found');
    }

    return { id, isRead: true };
  }

  /**
   * Without a userId we must NOT mark every user's notifications as read
   * (that was a global data-integrity leak).
   */
  async markAllRead(userId?: string) {
    if (!userId) return { count: 0 };

    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}

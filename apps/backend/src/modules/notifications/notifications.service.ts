import { Injectable, Optional } from '@nestjs/common';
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

  listForUser(userId?: string) {
    if (!userId) {
      return this.prisma.notification.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { isRead: true } });
  }

  async markAllRead(userId?: string) {
    if (userId) {
      return this.prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
    }
    return this.prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
  }
}

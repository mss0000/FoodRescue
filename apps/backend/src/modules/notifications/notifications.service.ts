// FR18 — creates + reads in-app notifications, and pushes them live via
// notification.gateway.ts. Hook this into every module that has a trigger event
// (donation accepted, pickup assigned, allocation created, etc.).
// TODO: add push/SMS/email channels — this only persists to DB + websocket for now.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { NotificationType } from '@prisma/client';
import { NotificationGateway } from './notification.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private notificationGateway: NotificationGateway,
  ) {}

  async notify(userId: string, type: NotificationType, message: string) {
    const notification = await this.prisma.notification.create({ data: { userId, type, message } });
    this.notificationGateway.pushToUser(userId, notification);
    return notification;
  }

  listForUser(userId: string) {
    return this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { isRead: true } });
  }

  // TODO: retry mechanism for failed deliveries once a push/SMS channel exists
}

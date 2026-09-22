import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationGateway {
  private readonly logger = new Logger(NotificationGateway.name);

  pushToUser(userId: string, payload: any) {
    this.logger.log(`[Notification to ${userId}]: ${payload?.title || payload?.message || 'New notification'}`);
  }
}

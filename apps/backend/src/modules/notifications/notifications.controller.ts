import { Controller, Get, Patch, Post, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  /**
   * Returns notifications for the currently authenticated user.
   * If no auth token, returns empty array (no global leak).
   */
  @UseGuards(JwtAuthGuard)
  @Get()
  listAll(@CurrentUser() user: any) {
    const userId = user?.id || user?.userId;
    return this.notificationsService.listForUser(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  listMine(@CurrentUser() user: any) {
    const userId = user?.id || user?.userId;
    return this.notificationsService.listForUser(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/read')
  markRead(@Param('id') id: string, @CurrentUser() user: any) {
    return this.notificationsService.markRead(id, user?.id || user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('read-all')
  markAllRead(@CurrentUser() user: any) {
    const userId = user?.id || user?.userId;
    return this.notificationsService.markAllRead(userId);
  }
}

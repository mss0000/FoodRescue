// REST fallback for clients that can't hold a socket open (e.g. a quick "where's my
// delivery" page refresh) — pairs with the gateway's live stream.
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TrackingService } from './tracking.service';

@Controller('tracking')
@UseGuards(JwtAuthGuard)
export class TrackingController {
  constructor(private trackingService: TrackingService) {}

  @Get('assignments/:assignmentId/latest')
  latest(@Param('assignmentId') assignmentId: string) {
    return this.trackingService.latestForAssignment(assignmentId);
  }

  @Get('assignments/:assignmentId/history')
  history(@Param('assignmentId') assignmentId: string) {
    return this.trackingService.historyForAssignment(assignmentId);
  }
}

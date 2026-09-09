// FR17 — persists a location trail. Live push happens through tracking.gateway.ts.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

export interface TrackingEventInput {
  assignmentId?: string;
  lat: number;
  lng: number;
}

@Injectable()
export class TrackingService {
  constructor(private prisma: PrismaService) {}

  record(input: TrackingEventInput) {
    return this.prisma.trackingEvent.create({ data: input });
  }

  // FR17 — "estimated arrival" style reads pull the latest point for an assignment.
  latestForAssignment(assignmentId: string) {
    return this.prisma.trackingEvent.findFirst({
      where: { assignmentId },
      orderBy: { recordedAt: 'desc' },
    });
  }

  historyForAssignment(assignmentId: string) {
    return this.prisma.trackingEvent.findMany({
      where: { assignmentId },
      orderBy: { recordedAt: 'asc' },
    });
  }
}

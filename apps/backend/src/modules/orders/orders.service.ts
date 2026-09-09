// NGO-facing view over PublicOrder rows created in marketplace.service.ts.
// Split out per project structure so order-fulfilment logic (payment webhooks, refunds)
// has somewhere to grow without bloating the marketplace module.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  listAll() {
    // TODO: filter by status/date range for the NGO order-fulfilment dashboard
    return this.prisma.publicOrder.findMany({ orderBy: { createdAt: 'desc' } });
  }

  markPickedUp(id: string) {
    return this.prisma.publicOrder.update({ where: { id }, data: { status: 'PICKED_UP', pickedUpAt: new Date() } });
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class InventoryRepository {
  constructor(private prisma: PrismaService) {}

  findByDonation(donationId: string) {
    return this.prisma.inventoryItem.findUnique({ where: { donationId } });
  }

  findById(id: string) {
    return this.prisma.inventoryItem.findUnique({ where: { id }, include: { transactions: true } });
  }

  listAvailable() {
    return this.prisma.inventoryItem.findMany({
      where: { remainingQuantity: { gt: 0 }, expiryAt: { gt: new Date() } },
    });
  }

  // FR18/FR19 — items expiring within the given window, still holding remaining stock
  findExpiringWithin(minutes: number) {
    const cutoff = new Date(Date.now() + minutes * 60_000);
    return this.prisma.inventoryItem.findMany({
      where: { remainingQuantity: { gt: 0 }, expiryAt: { lte: cutoff, gt: new Date() } },
    });
  }
}

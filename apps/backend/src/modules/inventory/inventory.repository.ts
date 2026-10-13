import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class InventoryRepository {
  constructor(private prisma: PrismaService) {}

  findByDonation(donationId: string) {
    return this.prisma.inventoryItem.findUnique({
      where: { donationId },
      include: { donation: true, transactions: true, allocations: true, publicListing: true },
    });
  }

  findById(id: string) {
    return this.prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        donation: true,
        transactions: true,
        allocations: { include: { organisation: true } },
        publicListing: true,
      },
    });
  }

  findAll() {
    return this.prisma.inventoryItem.findMany({
      include: {
        donation: true,
        transactions: true,
        allocations: { include: { organisation: true } },
        publicListing: true,
      },
      orderBy: { expiryAt: 'asc' },
    });
  }

  listAvailable() {
    return this.prisma.inventoryItem.findMany({
      where: { remainingQuantity: { gt: 0 } },
      include: {
        donation: true,
        allocations: { include: { organisation: true } },
        publicListing: true,
      },
      orderBy: { expiryAt: 'asc' },
    });
  }

  findExpiringWithin(minutes: number) {
    const now = new Date();
    const cutoff = new Date(now.getTime() + minutes * 60_000);
    return this.prisma.inventoryItem.findMany({
      where: {
        remainingQuantity: { gt: 0 },
        expiryAt: { gt: now, lte: cutoff },
      },
      include: { donation: true },
      orderBy: { expiryAt: 'asc' },
    });
  }
}

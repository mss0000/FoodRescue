import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class InventoryRepository {
  constructor(private prisma: PrismaService) {}

  private withAccurateAllocationStatus<T extends {
    remainingQuantity: number;
    allocatedQuantity: number;
    status: string;
  }>(item: T): T {
    if (item.status === 'EXPIRED' || item.status === 'DEPLETED') return item;
    const status = item.remainingQuantity <= 0
      ? 'FULLY_ALLOCATED'
      : item.allocatedQuantity > 0
        ? 'PARTIALLY_ALLOCATED'
        : 'AVAILABLE';
    return { ...item, status };
  }

  findByDonation(donationId: string) {
    return this.prisma.inventoryItem.findUnique({
      where: { donationId },
      include: { donation: true, transactions: true, allocations: true, publicListing: true },
    }).then((item) => item ? this.withAccurateAllocationStatus(item) : item);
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
    }).then((item) => item ? this.withAccurateAllocationStatus(item) : item);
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
    }).then((items) => items.map((item) => this.withAccurateAllocationStatus(item)));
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
    }).then((items) => items.map((item) => this.withAccurateAllocationStatus(item)));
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
    }).then((items) => items.map((item) => this.withAccurateAllocationStatus(item)));
  }
}

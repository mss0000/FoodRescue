// FR8 — NGO receipt turns a picked-up donation into an InventoryItem.
// FR13 — every quantity movement recorded as an append-only InventoryTransaction (BR15).
// BR9 — remainingQuantity must never go negative; always mutate inside a transaction.
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { InventoryRepository } from './inventory.repository';

@Injectable()
export class InventoryService {
  constructor(
    private prisma: PrismaService,
    private inventoryRepo: InventoryRepository,
  ) {}

  // Call once Pickup.status becomes PICKED_UP (logistics module) — FR8.
  async receiveFromDonation(donationId: string, ngoId: string, quantity: number, expiryAt: Date) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.create({
        data: { donationId, ngoId, totalQuantity: quantity, remainingQuantity: quantity, expiryAt },
      });
      await tx.inventoryTransaction.create({ data: { inventoryItemId: item.id, type: 'RECEIVED', quantity } });
      // TODO: bump Donation.status -> IN_INVENTORY here (donations module)
      return item;
    });
  }

  // Called by allocations.service.ts inside its own flow — BR9/BR10 enforced here.
  async reserveForAllocation(inventoryItemId: string, quantity: number) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({ where: { id: inventoryItemId } });
      if (!item) throw new NotFoundException('Inventory item not found');
      if (item.remainingQuantity < quantity) throw new BadRequestException('Not enough remaining quantity');

      const updated = await tx.inventoryItem.update({
        where: { id: inventoryItemId },
        data: { allocatedQuantity: { increment: quantity }, remainingQuantity: { decrement: quantity } },
      });
      await tx.inventoryTransaction.create({ data: { inventoryItemId, type: 'ALLOCATED', quantity } });
      return updated;
    });
  }

  listAvailable() {
    return this.inventoryRepo.listAvailable();
  }

  listExpiringWithin(minutes: number) {
    return this.inventoryRepo.findExpiringWithin(minutes); // FR18/FR19
  }

  getById(id: string) {
    return this.inventoryRepo.findById(id);
  }

  // TODO: markExpired() — scheduled job flipping stale items and writing an EXPIRED
  // InventoryTransaction (BR2, FR18).
}

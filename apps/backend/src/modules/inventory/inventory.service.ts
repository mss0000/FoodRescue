import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { InventoryRepository } from './inventory.repository';

@Injectable()
export class InventoryService {
  constructor(
    private prisma: PrismaService,
    private inventoryRepo: InventoryRepository,
  ) {}

  async receiveFromDonation(donationId: string, ngoId: string, quantity: number, unit: string, expiryAt: Date) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.create({
        data: {
          donationId,
          ngoId,
          totalQuantity: quantity,
          availableQuantity: quantity,
          allocatedQuantity: 0,
          deliveredQuantity: 0,
          distributedQuantity: 0,
          remainingQuantity: quantity,
          unit,
          expiryAt,
          status: 'AVAILABLE',
        },
      });
      await tx.inventoryTransaction.create({
        data: {
          inventoryItemId: item.id,
          type: 'RECEIVED',
          quantity,
          unit,
          note: 'Donation received into inventory ledger',
        },
      });
      return item;
    });
  }

  /**
   * Reserves stock for an allocation.
   *
   * Pass `tx` to enlist in an OUTER transaction — allocations must reserve and
   * create the allocation atomically, otherwise a later failure rolls back the
   * allocation but leaves the inventory reserved (stock leak).
   */
  async reserveForAllocation(
    inventoryItemId: string,
    quantity: number,
    tx?: Prisma.TransactionClient,
  ) {
    if (!(Number(quantity) > 0)) {
      throw new BadRequestException('Quantity must be greater than zero');
    }

    const run = async (client: Prisma.TransactionClient) => {
      const item = await client.inventoryItem.findUnique({ where: { id: inventoryItemId } });
      if (!item) throw new NotFoundException('Inventory item not found');
      if (item.remainingQuantity < quantity) {
        throw new BadRequestException(`Insufficient remaining quantity. Available: ${item.remainingQuantity}, Requested: ${quantity}`);
      }

      const updated = await client.inventoryItem.update({
        where: { id: inventoryItemId },
        data: {
          allocatedQuantity: { increment: quantity },
          availableQuantity: { decrement: quantity },
          remainingQuantity: { decrement: quantity },
          status: Math.max(0, item.remainingQuantity - quantity) === 0
            ? 'FULLY_ALLOCATED'
            : 'PARTIALLY_ALLOCATED',
        },
      });

      await client.inventoryTransaction.create({
        data: {
          inventoryItemId,
          type: 'ALLOCATED',
          quantity,
          unit: item.unit,
          note: `Allocated ${quantity} ${item.unit} to recipient organisation`,
        },
      });

      return updated;
    };

    return tx ? run(tx) : this.prisma.$transaction((client) => run(client));
  }

  async adjust(inventoryItemId: string, type: 'DAMAGED' | 'EXPIRED' | 'ADJUSTMENT', quantity: number, note: string) {
    // A negative quantity used to INCREMENT remaining/available stock (Prisma
    // `decrement: -5` adds 5), letting any NGO/admin mint inventory. Reject
    // non-positive values at the service boundary as well as in the DTO.
    if (!(Number(quantity) > 0)) {
      throw new BadRequestException('Quantity must be greater than zero');
    }

    return this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({ where: { id: inventoryItemId } });
      if (!item) throw new NotFoundException('Inventory item not found');
      if (item.remainingQuantity < quantity) {
        throw new BadRequestException('Cannot deduct more than remaining inventory quantity');
      }

      const updateData: any = {
        remainingQuantity: { decrement: quantity },
        availableQuantity: { decrement: quantity },
      };

      if (type === 'DAMAGED') updateData.damagedQuantity = { increment: quantity };
      if (type === 'EXPIRED') updateData.expiredQuantity = { increment: quantity };

      const updated = await tx.inventoryItem.update({
        where: { id: inventoryItemId },
        data: updateData,
      });

      await tx.inventoryTransaction.create({
        data: {
          inventoryItemId,
          type,
          quantity,
          unit: item.unit,
          note,
        },
      });

      return updated;
    });
  }

  findAll() {
    return this.inventoryRepo.findAll();
  }

  listAvailable() {
    return this.inventoryRepo.listAvailable();
  }

  listExpiringWithin(minutes: number) {
    return this.inventoryRepo.findExpiringWithin(minutes);
  }

  getById(id: string) {
    return this.inventoryRepo.findById(id);
  }
}

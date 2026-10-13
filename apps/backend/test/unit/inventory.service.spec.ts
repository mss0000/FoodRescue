import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InventoryService } from '../../src/modules/inventory/inventory.service';

// Mocks the Prisma $transaction callback with a tx object we control.
function makeService(item?: any) {
  const tx = {
    inventoryItem: {
      findUnique: jest.fn().mockResolvedValue(item ?? null),
      update: jest.fn().mockImplementation(async (args: any) => ({ ...(item ?? {}), ...args.data })),
    },
    inventoryTransaction: { create: jest.fn().mockResolvedValue({ id: 'tx-1' }) },
  };
  const prisma = {
    $transaction: jest.fn(async (cb: any) => cb(tx)),
  };
  const service = new InventoryService(prisma as any, {} as any);
  return { service, prisma, tx };
}

const availableItem = {
  id: 'inv-1',
  remainingQuantity: 100,
  availableQuantity: 100,
  allocatedQuantity: 0,
  unit: 'MEALS',
  status: 'AVAILABLE',
};

describe('InventoryService.reserveForAllocation', () => {
  it('reserves stock and records an ALLOCATED ledger transaction', async () => {
    const { service, tx } = makeService(availableItem);

    await service.reserveForAllocation('inv-1', 30);

    expect(tx.inventoryItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'inv-1' },
        data: expect.objectContaining({
          allocatedQuantity: { increment: 30 },
          availableQuantity: { decrement: 30 },
          remainingQuantity: { decrement: 30 },
        }),
      }),
    );
    expect(tx.inventoryTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'ALLOCATED', quantity: 30 }),
      }),
    );
  });

  it('marks the item FULLY_ALLOCATED when the reservation empties remaining stock', async () => {
    const { service, tx } = makeService({ ...availableItem, remainingQuantity: 30 });

    await service.reserveForAllocation('inv-1', 30);

    expect(tx.inventoryItem.update.mock.calls[0][0].data.status).toBe('FULLY_ALLOCATED');
  });

  it('marks the item PARTIALLY_ALLOCATED when stock remains', async () => {
    const { service, tx } = makeService(availableItem);

    await service.reserveForAllocation('inv-1', 30);

    expect(tx.inventoryItem.update.mock.calls[0][0].data.status).toBe('PARTIALLY_ALLOCATED');
  });

  it('rejects a reservation larger than remaining stock', async () => {
    const { service, tx } = makeService({ ...availableItem, remainingQuantity: 10 });

    await expect(service.reserveForAllocation('inv-1', 50)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    // Nothing should be written when the guard trips.
    expect(tx.inventoryItem.update).not.toHaveBeenCalled();
    expect(tx.inventoryTransaction.create).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for a missing inventory item', async () => {
    const { service } = makeService(null);

    await expect(service.reserveForAllocation('missing', 1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('InventoryService.adjust', () => {
  it('deducts damaged stock and increments the damagedQuantity bucket', async () => {
    const { service, tx } = makeService(availableItem);

    await service.adjust('inv-1', 'DAMAGED', 5, 'Spoiled in transit');

    expect(tx.inventoryItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          remainingQuantity: { decrement: 5 },
          availableQuantity: { decrement: 5 },
          damagedQuantity: { increment: 5 },
        }),
      }),
    );
    expect(tx.inventoryTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'DAMAGED', note: 'Spoiled in transit' }),
      }),
    );
  });

  it('rejects adjustments larger than remaining stock', async () => {
    const { service, tx } = makeService({ ...availableItem, remainingQuantity: 4 });

    await expect(service.adjust('inv-1', 'EXPIRED', 10, 'Past date')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.inventoryItem.update).not.toHaveBeenCalled();
  });
});

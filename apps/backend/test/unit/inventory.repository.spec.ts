import { InventoryRepository } from '../../src/modules/inventory/inventory.repository';

describe('InventoryRepository.findExpiringWithin', () => {
  it('returns only non-empty stock expiring after now and within the requested window', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repository = new InventoryRepository({
      inventoryItem: { findMany },
    } as any);

    const beforeCall = Date.now();
    await repository.findExpiringWithin(24 * 60);
    const afterCall = Date.now();

    const query = findMany.mock.calls[0][0];
    expect(query.where.remainingQuantity).toEqual({ gt: 0 });
    expect(query.where.expiryAt.gt.getTime()).toBeGreaterThanOrEqual(beforeCall);
    expect(query.where.expiryAt.gt.getTime()).toBeLessThanOrEqual(afterCall);
    expect(query.where.expiryAt.lte.getTime() - query.where.expiryAt.gt.getTime()).toBe(24 * 60 * 60_000);
  });
});

describe('InventoryRepository inventory statuses', () => {
  it('does not report fully allocated while a remaining balance exists', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'item-1',
        remainingQuantity: 12,
        allocatedQuantity: 88,
        status: 'FULLY_ALLOCATED',
      },
    ]);
    const repository = new InventoryRepository({
      inventoryItem: { findMany },
    } as any);

    const [item] = await repository.findAll();

    expect(item.status).toBe('PARTIALLY_ALLOCATED');
    expect(item.remainingQuantity).toBe(12);
  });
});

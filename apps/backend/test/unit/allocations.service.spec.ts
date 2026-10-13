import { BadRequestException } from '@nestjs/common';
import { AllocationsService } from '../../src/modules/allocations/allocations.service';

function makeService(request: any) {
  const tx = {
    foodRequest: {
      findUnique: jest.fn().mockResolvedValue(request),
      update: jest.fn().mockResolvedValue({}),
    },
    foodAllocation: { create: jest.fn().mockResolvedValue({ id: 'allocation-1' }) },
    delivery: { create: jest.fn().mockResolvedValue({ id: 'delivery-1' }) },
    notification: { create: jest.fn().mockResolvedValue({}) },
    volunteerProfile: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const prisma: any = {
    registeredOrganisation: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'org-1',
        userId: 'org-user-1',
        address: 'Recipient address',
        name: 'Recipient',
      }),
    },
    inventoryItem: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'item-1',
        unit: 'MEALS',
        donation: { foodName: 'Fresh meals', pickupAddress: 'Hub' },
      }),
    },
    $transaction: jest.fn((callback: any) => callback(tx)),
  };
  const inventoryService = { reserveForAllocation: jest.fn().mockResolvedValue({}) };
  const organisationsService = { isApproved: jest.fn().mockResolvedValue(true) };
  const service = new AllocationsService(prisma, inventoryService as any, organisationsService as any);

  return { service, prisma, tx, inventoryService };
}

describe('AllocationsService.create with food requests', () => {
  const allocation = {
    inventoryItemId: 'item-1',
    organisationId: 'org-1',
    requestId: 'request-1',
    quantity: 4,
  };

  it('rejects allocating a requested item to another organisation before reserving stock', async () => {
    const { service, tx, inventoryService } = makeService({
      id: 'request-1',
      organisationId: 'org-2',
      inventoryItemId: 'item-1',
      quantity: 4,
      status: 'PENDING',
      allocations: [],
    });

    await expect(service.create(allocation as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(inventoryService.reserveForAllocation).not.toHaveBeenCalled();
    expect(tx.foodAllocation.create).not.toHaveBeenCalled();
  });

  it('rejects an allocation that does not use the food item requested', async () => {
    const { service, tx, inventoryService } = makeService({
      id: 'request-1',
      organisationId: 'org-1',
      inventoryItemId: 'another-item',
      quantity: 4,
      status: 'PENDING',
      allocations: [],
    });

    await expect(service.create(allocation as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(inventoryService.reserveForAllocation).not.toHaveBeenCalled();
    expect(tx.foodAllocation.create).not.toHaveBeenCalled();
  });

  it('marks a request fulfilled based on previously allocated quantity', async () => {
    const { service, tx } = makeService({
      id: 'request-1',
      organisationId: 'org-1',
      inventoryItemId: 'item-1',
      quantity: 10,
      status: 'PARTIALLY_FULFILLED',
      allocations: [{ quantity: 6 }],
    });

    await service.create({ ...allocation, quantity: 4 } as any);

    expect(tx.foodRequest.update).toHaveBeenCalledWith({
      where: { id: 'request-1' },
      data: { status: 'FULFILLED' },
    });
  });
});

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
        acceptedFoodTypes: 'VEG',
        acceptedFoodCategories: 'COOKED_MEALS',
      }),
    },
    inventoryItem: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'item-1',
        unit: 'MEALS',
        donation: {
          foodName: 'Fresh meals',
          pickupAddress: 'Hub',
          foodType: 'VEG',
          category: 'COOKED_MEALS',
        },
      }),
    },
    foodRequest: { findMany: jest.fn().mockResolvedValue([]) },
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

  it('rejects food that is outside the recipient organisation preferences', async () => {
    const { service, tx, inventoryService, prisma } = makeService(null);
    prisma.inventoryItem.findUnique.mockResolvedValue({
      id: 'item-1',
      unit: 'MEALS',
      donation: {
        foodName: 'Mixed meals',
        pickupAddress: 'Hub',
        foodType: 'NON_VEG',
        category: 'COOKED_MEALS',
      },
    });

    await expect(service.create({ ...allocation, requestId: undefined } as any))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(inventoryService.reserveForAllocation).not.toHaveBeenCalled();
    expect(tx.foodAllocation.create).not.toHaveBeenCalled();
  });

  it('rejects an allocation whose category does not match the open request', async () => {
    const { service, tx, inventoryService } = makeService({
      id: 'request-1',
      organisationId: 'org-1',
      inventoryItemId: 'item-1',
      foodType: 'VEG',
      category: 'BAKERY',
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

  describe('AllocationsService.listOpenRequests for inventory items', () => {
    it('only returns requests whose organisation and requested food match the selected item', async () => {
      const { service, prisma } = makeService(null);
      prisma.foodRequest.findMany.mockResolvedValue([
        {
          id: 'compatible',
          foodType: 'VEG',
          category: 'COOKED_MEALS',
          quantity: 20,
          allocations: [],
          organisation: { acceptedFoodTypes: 'VEG', acceptedFoodCategories: 'COOKED_MEALS' },
        },
        {
          id: 'wrong-type',
          foodType: 'NON_VEG',
          category: 'COOKED_MEALS',
          quantity: 20,
          allocations: [],
          organisation: { acceptedFoodTypes: 'VEG', acceptedFoodCategories: 'COOKED_MEALS' },
        },
        {
          id: 'wrong-category',
          foodType: 'VEG',
          category: 'BAKERY',
          quantity: 20,
          allocations: [],
          organisation: { acceptedFoodTypes: 'VEG', acceptedFoodCategories: 'COOKED_MEALS' },
        },
      ]);

      const result = await service.listOpenRequests('item-1');

      expect(result.map((request) => request.id)).toEqual(['compatible']);
      expect(result[0].remainingQuantity).toBe(20);
    });
  });
});

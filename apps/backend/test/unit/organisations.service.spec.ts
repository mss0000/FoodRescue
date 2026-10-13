import { ForbiddenException } from '@nestjs/common';
import { OrganisationsService } from '../../src/modules/organisations/organisations.service';

function makeService(overrides: {
  org?: any;
  delivery?: any;
  inventoryItem?: any;
} = {}) {
  const prisma: any = {
    registeredOrganisation: {
      // Used by assertCallerMayManageOrg (findUnique) and confirmDeliveryReceipt (findFirst).
      findUnique: jest.fn().mockResolvedValue(overrides.org ?? { id: 'org-1', userId: 'user-1' }),
      findFirst: jest.fn().mockResolvedValue(overrides.org ?? { id: 'org-1', userId: 'user-1' }),
      update: jest.fn().mockResolvedValue({ id: 'org-1' }),
    },
    inventoryItem: {
      findFirst: jest.fn().mockResolvedValue(overrides.inventoryItem ?? {
        id: 'item-1',
        remainingQuantity: 10,
        unit: 'MEALS',
        donation: { foodType: 'VEG', category: 'COOKED_MEALS' },
      }),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({}),
    },
    foodRequest: { create: jest.fn().mockResolvedValue({ id: 'request-1' }) },
    user: { findFirst: jest.fn().mockResolvedValue(null) },
    notification: { create: jest.fn().mockResolvedValue({}) },
    delivery: {
      findUnique: jest.fn().mockResolvedValue(overrides.delivery ?? null),
      update: jest.fn().mockResolvedValue({}),
    },
    foodAllocation: { update: jest.fn().mockResolvedValue({}) },
    inventoryTransaction: { create: jest.fn().mockResolvedValue({}) },
    distributionRecord: { create: jest.fn().mockResolvedValue({ id: 'dr-1' }) },
  };
  prisma.$transaction = jest.fn((cb: any) => cb(prisma));

  const service = new OrganisationsService(prisma);
  return { service, prisma };
}

describe('OrganisationsService.addRequirement for available food', () => {
  it('creates a request tied to the chosen inventory item and adopts its food details', async () => {
    const { service, prisma } = makeService({
      org: { id: 'org-1', userId: 'user-1', verificationStatus: 'APPROVED', capacity: 30 },
    });

    await service.addRequirement(
      'org-1',
      { inventoryItemId: 'item-1', quantity: 5, priority: 'HIGH' },
      { id: 'user-1', role: 'REGISTERED_ORGANISATION' },
    );

    expect(prisma.foodRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organisationId: 'org-1',
        inventoryItemId: 'item-1',
        foodType: 'VEG',
        category: 'COOKED_MEALS',
        quantity: 5,
        unit: 'MEALS',
        priority: 'HIGH',
      }),
    });
  });

  it('rejects a requested quantity above current availability', async () => {
    const { service, prisma } = makeService({
      org: { id: 'org-1', userId: 'user-1', verificationStatus: 'APPROVED', capacity: 30 },
      inventoryItem: {
        id: 'item-1',
        remainingQuantity: 3,
        unit: 'MEALS',
        donation: { foodType: 'VEG', category: 'COOKED_MEALS' },
      },
    });

    await expect(
      service.addRequirement(
        'org-1',
        { inventoryItemId: 'item-1', quantity: 5 },
        { id: 'user-1', role: 'REGISTERED_ORGANISATION' },
      ),
    ).rejects.toThrow('Requested quantity exceeds');
    expect(prisma.foodRequest.create).not.toHaveBeenCalled();
  });
});

describe('OrganisationsService.updateProfile', () => {
  it('whitelists self-updatable fields and drops privileged ones (no self-approval)', async () => {
    const { service, prisma } = makeService();

    await service.updateProfile(
      'org-1',
      { name: 'New Name', capacity: 80, verificationStatus: 'APPROVED', ngoId: 'hacked' },
      { id: 'user-1', role: 'REGISTERED_ORGANISATION' },
    );

    expect(prisma.registeredOrganisation.update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: { name: 'New Name', capacity: 80 },
    });
  });

  it('blocks a non-owner from editing the organisation', async () => {
    const { service, prisma } = makeService({ org: { id: 'org-1', userId: 'user-1' } });

    await expect(
      service.updateProfile('org-1', { name: 'x' }, { id: 'someone-else', role: 'REGISTERED_ORGANISATION' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.registeredOrganisation.update).not.toHaveBeenCalled();
  });

  it('lets NGO/admin staff edit any organisation', async () => {
    const { service, prisma } = makeService({ org: { id: 'org-1', userId: 'user-1' } });

    await service.updateProfile('org-1', { name: 'x' }, { id: 'admin-1', role: 'CENTRAL_NGO' });

    expect(prisma.registeredOrganisation.update).toHaveBeenCalled();
  });
});

describe('OrganisationsService.recordDistribution', () => {
  it('blocks recording a distribution for an organisation the caller does not manage', async () => {
    const { service, prisma } = makeService({ org: { id: 'org-1', userId: 'user-1' } });

    await expect(
      service.recordDistribution(
        'org-1',
        {
          quantityReceived: 10,
          quantityDistributed: 5,
          numberOfBeneficiaries: 5,
        } as any,
        { id: 'intruder', role: 'REGISTERED_ORGANISATION' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.distributionRecord.create).not.toHaveBeenCalled();
  });
});

describe('OrganisationsService.confirmDeliveryReceipt', () => {
  it('blocks confirming a delivery that is not addressed to the caller organisation', async () => {
    const { service, prisma } = makeService({
      org: { id: 'org-1', userId: 'user-1' },
      delivery: { id: 'd-1', organisationId: 'org-9' },
    });

    await expect(
      service.confirmDeliveryReceipt('d-1', { quantityReceived: 5 } as any, {
        id: 'user-1',
        role: 'REGISTERED_ORGANISATION',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.delivery.update).not.toHaveBeenCalled();
  });
});

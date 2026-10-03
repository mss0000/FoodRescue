import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MarketplaceService } from '../../src/modules/marketplace/marketplace.service';

// Prisma $transaction is mocked to invoke the callback with a controlled tx.
function makeService(opts: {
  listing?: any;
  publicUser?: any;
  inventoryItem?: any;
}) {
  const {
    listing = null,
    publicUser = { id: 'pu-1', userId: 'u-1' },
    inventoryItem = { id: 'inv-1', remainingQuantity: 50, unit: 'MEALS', donation: {} },
  } = opts;

  const tx = {
    publicUserProfile: {
      findFirst: jest.fn().mockResolvedValue(publicUser ?? null),
      create: jest.fn().mockResolvedValue({ id: 'pu-new' }),
    },
    publicListing: {
      findUnique: jest.fn().mockResolvedValue(listing),
      update: jest.fn().mockResolvedValue({}),
    },
    publicClaim: { create: jest.fn().mockResolvedValue({ id: 'claim-1' }) },
    inventoryTransaction: { create: jest.fn().mockResolvedValue({}) },
    inventoryItem: { findUnique: jest.fn().mockResolvedValue(inventoryItem) },
    notification: { create: jest.fn().mockResolvedValue({ id: 'n-1' }) },
  };
  const prisma = { $transaction: jest.fn(async (cb: any) => cb(tx)) };
  const service = new MarketplaceService(prisma as any);
  return { service, prisma, tx };
}

describe('MarketplaceService.claim', () => {
  const activeListing = {
    id: 'l-1',
    status: 'ACTIVE',
    quantityAvailable: 10,
    availableUntil: new Date(Date.now() + 86_400_000).toISOString(),
    maxPerUser: null,
    mode: 'FREE',
    pricePerUnit: null,
    inventoryItemId: 'inv-1',
  };

  it('rejects a claim of zero or negative quantity before touching the database', async () => {
    const { service, prisma } = makeService({ listing: activeListing });

    await expect(service.claim('u-1', { listingId: 'l-1', quantity: 0 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for a missing listing', async () => {
    const { service } = makeService({ listing: null });

    await expect(
      service.claim('u-1', { listingId: 'missing', quantity: 1 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects claiming more than the available stock', async () => {
    const { service } = makeService({ listing: activeListing });

    await expect(service.claim('u-1', { listingId: 'l-1', quantity: 99 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects claiming past the availableUntil deadline', async () => {
    const { service } = makeService({
      listing: { ...activeListing, availableUntil: new Date(Date.now() - 1000).toISOString() },
    });

    await expect(service.claim('u-1', { listingId: 'l-1', quantity: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('enforces maxPerUser across combined claim size', async () => {
    const { service } = makeService({ listing: { ...activeListing, maxPerUser: 2 } });

    await expect(service.claim('u-1', { listingId: 'l-1', quantity: 3 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('creates the claim, decrements stock, and auto-closes the listing when exhausted', async () => {
    const { service, tx } = makeService({ listing: { ...activeListing, quantityAvailable: 3 } });

    const claim: any = await service.claim('u-1', { listingId: 'l-1', quantity: 3 });

    // claim() returns a wrapper { claim, claimCode, availableUntil, pickupAddress }.
    expect(claim.claim.id).toBe('claim-1');
    expect(claim.claimCode).toEqual(expect.stringMatching(/^CLAIM-/));
    expect(tx.publicClaim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ quantity: 3, status: 'RESERVED' }),
      }),
    );
    expect(tx.publicListing.update).toHaveBeenCalledWith({
      where: { id: 'l-1' },
      data: { quantityAvailable: 0, status: 'EXHAUSTED' },
    });
    expect(tx.inventoryTransaction.create).toHaveBeenCalled();
  });

  it('keeps the listing ACTIVE when stock remains after the claim', async () => {
    const { service, tx } = makeService({ listing: activeListing });

    await service.claim('u-1', { listingId: 'l-1', quantity: 4 });

    expect(tx.publicListing.update).toHaveBeenCalledWith({
      where: { id: 'l-1' },
      data: { quantityAvailable: 6, status: 'ACTIVE' },
    });
  });
});

describe('MarketplaceService.publish', () => {
  it('rejects LOW_COST listings without a positive pricePerUnit', async () => {
    const { service, prisma } = makeService({});

    await expect(
      service.publish('ngo-1', {
        inventoryItemId: 'inv-1',
        title: 'Stale bread',
        mode: 'LOW_COST',
        quantity: 5,
        availableUntil: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

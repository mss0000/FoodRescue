import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MarketplaceService } from '../../src/modules/marketplace/marketplace.service';

// Prisma $transaction is mocked to invoke the callback with a controlled tx.
function makeService(opts: {
  listing?: any;
  publicUser?: any;
  inventoryItem?: any;
  notifications?: any;
  users?: any[];
}) {
  const {
    listing = null,
    publicUser = { id: 'pu-1', userId: 'u-1' },
    inventoryItem = { id: 'inv-1', remainingQuantity: 50, unit: 'MEALS', donation: {} },
    notifications = undefined,
    users = [],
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
  const prisma = {
    $transaction: jest.fn(async (cb: any) => cb(tx)),
    user: { findMany: jest.fn().mockResolvedValue(users) },
  };
  const service = new MarketplaceService(prisma as any, notifications);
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
  it('publishes under the actual Central NGO database ID', async () => {
    const prisma = {
      centralNGO: { findFirst: jest.fn().mockResolvedValue({ id: 'actual-ngo-id' }) },
    };
    const service = new MarketplaceService(prisma as any);
    const publish = jest.spyOn(service, 'publish').mockResolvedValue({ id: 'listing-1' } as any);
    const data = {
      inventoryItemId: 'inv-1',
      title: 'Surplus meals',
      mode: 'FREE' as const,
      quantity: 5,
      availableUntil: new Date(Date.now() + 86_400_000).toISOString(),
    };

    await service.publishForCurrentNgo(data, 'publisher-1');

    expect(prisma.centralNGO.findFirst).toHaveBeenCalledWith({ select: { id: true } });
    expect(publish).toHaveBeenCalledWith('actual-ngo-id', data, 'publisher-1');
  });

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

describe('MarketplaceService.publish — new listing broadcast', () => {
  const validPublish = {
    inventoryItemId: 'inv-1',
    title: 'Surplus vegetable trays',
    mode: 'FREE' as const,
    quantity: 10,
    unit: 'MEALS',
    availableUntil: new Date(Date.now() + 86_400_000).toISOString(),
  };

  // `order` records the relative order of "committed" (transaction resolved) vs
// "notified" (broadcast sent) so we can prove the broadcast is post-commit.
  function makePublishService(
    users: any[],
    notifications: any = { notifyMany: jest.fn() },
    order: string[] = [],
  ) {
    const tx = {
      inventoryItem: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'inv-1',
          remainingQuantity: 50,
          availableQuantity: 50,
          unit: 'MEALS',
          donation: { description: 'desc', category: 'VEG', pickupAddress: 'Hub' },
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      publicListing: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({
          id: 'l-new',
          title: validPublish.title,
          mode: 'FREE',
          quantityAvailable: 10,
          unit: 'MEALS',
          pickupAddress: 'Hub',
          availableUntil: new Date(),
        }),
      },
      inventoryTransaction: { create: jest.fn().mockResolvedValue({}) },
    };

    const prisma = {
      $transaction: jest.fn(async (cb: any) => {
        order.push('committed');
        return cb(tx);
      }),
      user: { findMany: jest.fn().mockResolvedValue(users) },
    };
    const service = new MarketplaceService(prisma as any, notifications);
    return { service, prisma, tx, notifications };
  }

  it('notifies every active user when a listing goes live', async () => {
    const notifications = { notifyMany: jest.fn().mockResolvedValue({ count: 3 }) };
    const { service } = makePublishService(
      [{ id: 'u-1' }, { id: 'u-2' }, { id: 'u-3' }],
      notifications,
    );

    await service.publish('ngo-1', validPublish, 'u-publisher');

    expect(notifications.notifyMany).toHaveBeenCalledTimes(1);
    const [recipients, type, message, title, link] = notifications.notifyMany.mock.calls[0];
    expect(recipients).toEqual(['u-1', 'u-2', 'u-3']);
    expect(type).toBe('PUBLIC_LISTING_AVAILABLE');
    expect(title).toBe('New Surplus Food Available');
    expect(message).toContain('Surplus vegetable trays');
    expect(link).toBe('/marketplace/l-new');
  });

  it('never notifies the publisher about their own listing', async () => {
    const notifications = { notifyMany: jest.fn().mockResolvedValue({ count: 2 }) };
    const { service } = makePublishService([{ id: 'u-1' }, { id: 'u-2' }], notifications);

    await service.publish('ngo-1', validPublish, 'u-1');

    const [recipients] = notifications.notifyMany.mock.calls[0];
    expect(recipients).toEqual(['u-2']);
  });

  it('only targets ACTIVE accounts', async () => {
    const notifications = { notifyMany: jest.fn().mockResolvedValue({ count: 1 }) };
    const { service, prisma } = makePublishService([{ id: 'u-1' }], notifications);

    await service.publish('ngo-1', validPublish, 'u-publisher');

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });
  });

  it('broadcasts only AFTER the transaction commits', async () => {
    const order: string[] = [];
    const notifications = {
      notifyMany: jest.fn(async () => {
        order.push('notified');
        return { count: 1 };
      }),
    };
    const { service } = makePublishService([{ id: 'u-1' }], notifications, order);

    await service.publish('ngo-1', validPublish, 'u-publisher');

    expect(order).toEqual(['committed', 'notified']);
  });

  it('still publishes when the notification broadcast fails', async () => {
    const notifications = {
      notifyMany: jest.fn().mockRejectedValue(new Error('notifications table down')),
    };
    const { service, tx } = makePublishService([{ id: 'u-1' }], notifications);

    const result = await service.publish('ngo-1', validPublish, 'u-publisher');

    expect(result.id).toBe('l-new');
    expect(tx.publicListing.create).toHaveBeenCalled();
  });

  it('does not broadcast when the notifications service is not wired (@Optional)', async () => {
    // `null` (rather than `undefined`) so the factory's default mock is not applied.
    const { service, prisma } = makePublishService([{ id: 'u-1' }], null);

    await service.publish('ngo-1', validPublish, 'u-publisher');

    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });
});

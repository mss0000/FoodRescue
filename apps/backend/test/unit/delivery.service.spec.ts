import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DeliveryService } from '../../src/modules/logistics/delivery.service';

function makeService(delivery?: any) {
  const prisma = {
    delivery: {
      findUnique: jest.fn().mockResolvedValue(delivery ?? null),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({ ...delivery, status: 'UPDATED' }),
    },
    donation: { update: jest.fn().mockResolvedValue({}) },
    notification: { create: jest.fn().mockResolvedValue({}) },
    volunteerProfile: {
      findUnique: jest.fn().mockResolvedValue({ verificationStatus: 'VERIFIED' }),
    },
    deliveryVolunteer: { findUnique: jest.fn(), update: jest.fn() },
    proofOfDelivery: { create: jest.fn().mockResolvedValue({ id: 'proof-1' }) },
  };
  const service = new DeliveryService(prisma as any);
  return { service, prisma };
}

const inTransitDelivery = {
  id: 'd-1',
  status: 'IN_TRANSIT',
  organisationId: 'org-1',
  pickupAddress: '1 Pickup St',
  organisation: { userId: 'org-user-1', name: 'Sunshine Shelter' },
  allocation: { inventoryItem: { donationId: 'don-1' } },
  volunteerAssignments: [{ volunteer: { userId: 'vol-user-1' } }],
};

describe('DeliveryService.updateStatus', () => {
  it('rejects an unknown status value', async () => {
    const { service } = makeService(inTransitDelivery);

    await expect(
      service.updateStatus('d-1', 'TELEPORTED', undefined, { userId: 'vol-user-1', role: 'VOLUNTEER' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an illegal transition (CREATED → COMPLETED)', async () => {
    const { service, prisma } = makeService({ ...inTransitDelivery, status: 'CREATED' });

    await expect(
      service.updateStatus('d-1', 'COMPLETED', undefined, { role: 'CENTRAL_NGO' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.delivery.update).not.toHaveBeenCalled();
  });

  it('allows a legal transition for the assigned volunteer', async () => {
    const { service, prisma } = makeService(inTransitDelivery);

    await service.updateStatus('d-1', 'DELIVERED', undefined, {
      userId: 'vol-user-1',
      role: 'VOLUNTEER',
    });

    expect(prisma.delivery.update).toHaveBeenCalledWith({
      where: { id: 'd-1' },
      data: { status: 'DELIVERED', completedAt: expect.any(Date) },
    });
  });

  it('blocks a volunteer who is NOT assigned to the delivery (IDOR guard)', async () => {
    const { service, prisma } = makeService(inTransitDelivery);

    await expect(
      service.updateStatus('d-1', 'DELIVERED', undefined, {
        userId: 'someone-else',
        role: 'VOLUNTEER',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.delivery.update).not.toHaveBeenCalled();
  });

  it('lets NGO/admin staff update any delivery', async () => {
    const { service, prisma } = makeService(inTransitDelivery);

    await service.updateStatus('d-1', 'DELIVERED', undefined, {
      userId: 'admin-1',
      role: 'CENTRAL_NGO',
    });

    expect(prisma.delivery.update).toHaveBeenCalled();
  });

  it('blocks a pending volunteer from browsing delivery tasks', async () => {
    const { service, prisma } = makeService(inTransitDelivery);
    prisma.volunteerProfile.findUnique.mockResolvedValue({ verificationStatus: 'PENDING' });

    await expect(service.assertCanBrowseTasks('vol-user-1')).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.delivery.findMany).not.toHaveBeenCalled();
  });
});

describe('DeliveryService.respondToTask', () => {
  it('blocks a volunteer responding to someone else\'s assignment (IDOR guard)', async () => {
    const { service, prisma } = makeService(inTransitDelivery);
    prisma.deliveryVolunteer.findUnique.mockResolvedValue({
      id: 'a-1',
      deliveryId: 'd-1',
      volunteer: { userId: 'vol-user-1' },
      delivery: inTransitDelivery,
    });

    await expect(
      service.respondToTask('a-1', true, { userId: 'other-user', role: 'VOLUNTEER' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.deliveryVolunteer.update).not.toHaveBeenCalled();
  });
});

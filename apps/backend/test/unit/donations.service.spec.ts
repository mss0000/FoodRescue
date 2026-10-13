import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DonationsService } from '../../src/modules/donations/donations.service';

function makeService(donation?: any) {
  const donationsRepo = {
    findById: jest.fn().mockResolvedValue(donation ?? null),
    update: jest.fn().mockResolvedValue({ ...donation, status: 'UPDATED' }),
    updateStatus: jest.fn().mockResolvedValue({ ...donation, status: 'REJECTED' }),
    create: jest.fn(),
    findByDonor: jest.fn(),
    findAll: jest.fn(),
  };
  const prisma = {
    donorProfile: { findFirst: jest.fn().mockResolvedValue(null), findUnique: jest.fn().mockResolvedValue(null) },
    centralNGO: { findFirst: jest.fn().mockResolvedValue({ id: 'ngo-1' }), create: jest.fn() },
    user: { findFirst: jest.fn().mockResolvedValue(null) },
    notification: { create: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn(),
  };
  const service = new DonationsService(donationsRepo as any, prisma as any);
  return { service, donationsRepo, prisma };
}

describe('DonationsService.create', () => {
  it('rejects a donation whose expiry is already in the past', async () => {
    const { service, donationsRepo } = makeService();

    await expect(
      service.create('donor-1', { expiryAt: new Date(Date.now() - 3600_000).toISOString() } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(donationsRepo.create).not.toHaveBeenCalled();
  });

  it('rejects a donation that expires before it is available for pickup', async () => {
    const { service, donationsRepo } = makeService();
    const availableFrom = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const expiryAt = new Date(availableFrom.getTime() - 60 * 1000);

    await expect(
      service.create('donor-1', {
        availableFrom: availableFrom.toISOString(),
        expiryAt: expiryAt.toISOString(),
      } as any),
    ).rejects.toMatchObject({
      message: 'Expiry time must be later than the available pickup time',
    });
    expect(donationsRepo.create).not.toHaveBeenCalled();
  });

  it('rejects a donation whose pickup availability is in the past', async () => {
    const { service, donationsRepo } = makeService();

    await expect(
      service.create('donor-1', {
        availableFrom: new Date(Date.now() - 60 * 1000).toISOString(),
        expiryAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      } as any),
    ).rejects.toMatchObject({
      message: 'Pickup availability must be now or a future date and time',
    });
    expect(donationsRepo.create).not.toHaveBeenCalled();
  });
});

describe('DonationsService.update', () => {
  it('rejects edits after the donation left CREATED/PENDING_VERIFICATION', async () => {
    const { service, donationsRepo } = makeService({ id: 'd-1', status: 'ACCEPTED' });

    await expect(
      service.update('d-1', { foodName: 'New name' } as any, { role: 'CENTRAL_NGO' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(donationsRepo.update).not.toHaveBeenCalled();
  });

  it('allows edits while still PENDING_VERIFICATION', async () => {
    const { service, donationsRepo } = makeService({ id: 'd-1', status: 'PENDING_VERIFICATION' });

    const result = await service.update(
      'd-1',
      { foodName: 'New name' } as any,
      { role: 'CENTRAL_NGO' } as any,
    );

    expect(donationsRepo.update).toHaveBeenCalledWith('d-1', { foodName: 'New name' });
    expect(result.status).toBe('UPDATED');
  });

  it('blocks a donor from editing another donor\'s donation (IDOR guard)', async () => {
    const { service, donationsRepo, prisma } = makeService({
      id: 'd-1',
      status: 'PENDING_VERIFICATION',
      donorId: 'donor-1',
    });
    prisma.donorProfile.findFirst.mockResolvedValue({ id: 'donor-2', userId: 'user-2' });

    await expect(
      service.update('d-1', { foodName: 'hijacked' } as any, { id: 'user-2', role: 'DONOR' } as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(donationsRepo.update).not.toHaveBeenCalled();
  });

  it('lets a donor edit their OWN donation', async () => {
    const { service, donationsRepo, prisma } = makeService({
      id: 'd-1',
      status: 'PENDING_VERIFICATION',
      donorId: 'donor-1',
    });
    prisma.donorProfile.findFirst.mockResolvedValue({ id: 'donor-1', userId: 'user-1' });

    const result = await service.update(
      'd-1',
      { foodName: 'New name' } as any,
      { id: 'user-1', role: 'DONOR' } as any,
    );

    expect(donationsRepo.update).toHaveBeenCalled();
    expect(result.status).toBe('UPDATED');
  });
});

describe('DonationsService.getByIdForCaller', () => {
  it('lets staff read any donation', async () => {
    const { service } = makeService({ id: 'd-1', donorId: 'donor-1' });

    await expect(
      service.getByIdForCaller('d-1', { role: 'CENTRAL_NGO' } as any),
    ).resolves.toMatchObject({ id: 'd-1' });
  });

  it('blocks a donor from reading another donor\'s donation (IDOR guard)', async () => {
    const { service, prisma } = makeService({ id: 'd-1', donorId: 'donor-1' });
    prisma.donorProfile.findFirst.mockResolvedValue({ id: 'donor-2', userId: 'user-2' });

    await expect(
      service.getByIdForCaller('d-1', { id: 'user-2', role: 'DONOR' } as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets a donor read their own donation', async () => {
    const { service, prisma } = makeService({ id: 'd-1', donorId: 'donor-1' });
    prisma.donorProfile.findFirst.mockResolvedValue({ id: 'donor-1', userId: 'user-1' });

    await expect(
      service.getByIdForCaller('d-1', { id: 'user-1', role: 'DONOR' } as any),
    ).resolves.toMatchObject({ id: 'd-1' });
  });
});

describe('DonationsService.verify (rejection path)', () => {
  it('requires a rejectionReason when rejecting', async () => {
    const { service } = makeService({ id: 'd-1', status: 'PENDING_VERIFICATION' });

    await expect(service.verify('d-1', { accept: false } as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('sets status to REJECTED with a reason and notifies the donor', async () => {
    const { service, donationsRepo, prisma } = makeService({
      id: 'd-1',
      status: 'PENDING_VERIFICATION',
      foodName: 'Biryani',
      donorId: 'donor-1',
    });
    prisma.donorProfile.findUnique.mockResolvedValue({ userId: 'user-1' });

    const result = await service.verify('d-1', {
      accept: false,
      rejectionReason: 'Not fit for distribution',
    } as any);

    expect(donationsRepo.updateStatus).toHaveBeenCalledWith(
      'd-1',
      'REJECTED',
      expect.objectContaining({ rejectionReason: 'Not fit for distribution' }),
    );
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', type: 'DONATION_REJECTED' }),
      }),
    );
    expect(result.donation.status).toBe('REJECTED');
  });
});

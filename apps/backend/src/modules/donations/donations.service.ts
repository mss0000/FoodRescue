import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DonationsRepository } from './donations.repository';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';
import { PrismaService } from '../../database/prisma.service';

type Caller = { id?: string; userId?: string; role?: string };

@Injectable()
export class DonationsService {
  constructor(
    private donationsRepo: DonationsRepository,
    private prisma: PrismaService,
  ) {}

  private isStaff(role?: string) {
    return role === 'CENTRAL_NGO' || role === 'PLATFORM_ADMIN';
  }

  /** Resolves the caller's donor profile (accepts a user id or donor id). */
  private findCallerDonor(caller?: Caller) {
    const callerId = caller?.userId || caller?.id;
    if (!callerId) return null;
    return this.prisma.donorProfile.findFirst({
      where: { OR: [{ id: callerId }, { userId: callerId }] },
    });
  }

  async create(userIdOrDonorId: string, dto: CreateDonationDto) {
    const availableFrom = dto.availableFrom ? new Date(dto.availableFrom) : null;
    if (availableFrom && availableFrom < new Date()) {
      throw new BadRequestException('Pickup availability must be now or a future date and time');
    }

    const expiryAt = new Date(dto.expiryAt);
    if (expiryAt <= new Date()) {
      throw new BadRequestException('Expiry time must be in the future');
    }
    if (availableFrom && expiryAt <= availableFrom) {
      throw new BadRequestException('Expiry time must be later than the available pickup time');
    }

    // Resolve DonorProfile
    let donor = await this.prisma.donorProfile.findFirst({
      where: { OR: [{ id: userIdOrDonorId }, { userId: userIdOrDonorId }] },
    });

    if (!donor) {
      // Create donor profile for user if missing
      donor = await this.prisma.donorProfile.create({
        data: {
          userId: userIdOrDonorId,
          donorType: 'RESTAURANT',
          organizationName: 'Food Donor',
        },
      });
    }

    // Resolve Central NGO
    let ngo = await this.prisma.centralNGO.findFirst();
    if (!ngo) {
      ngo = await this.prisma.centralNGO.create({
        data: {
          name: 'Hope Central Food Bank',
          address: '100 Food Rescue Blvd, Metro City',
          phone: '+1-800-RESCUE',
          email: 'hub@shareplate.org',
        },
      });
    }

    // Check expiry urgency automatically
    const hoursToExpiry = (new Date(dto.expiryAt).getTime() - Date.now()) / (1000 * 3600);
    const isUrgent = dto.isUrgent || hoursToExpiry <= 4;
    const urgencyLevel = dto.urgencyLevel || (isUrgent ? 'URGENT' : hoursToExpiry <= 8 ? 'HIGH' : 'NORMAL');

    const donation = await this.donationsRepo.create(donor.id, ngo.id, {
      ...dto,
      isUrgent,
      urgencyLevel,
    });

    // Create notification for Central NGO staff
    const ngoStaff = await this.prisma.user.findFirst({
      where: { role: 'CENTRAL_NGO' },
    });
    if (ngoStaff) {
      await this.prisma.notification.create({
        data: {
          userId: ngoStaff.id,
          title: isUrgent ? 'URGENT: New Donation Awaiting Review' : 'New Donation Awaiting Review',
          message: `"${donation.foodName}" (${donation.quantity} ${donation.unit}) has been submitted by donor.`,
          type: isUrgent ? 'URGENT_RESCUE' : 'GENERAL',
        },
      });
    }

    return donation;
  }

  async update(id: string, dto: UpdateDonationDto, caller?: Caller) {
    const donation = await this.getById(id);

    // Ownership: a donor may only edit their own donation (staff exempt). Without
    // this any donor could overwrite another donor's record by id.
    if (!this.isStaff(caller?.role)) {
      const donor = await this.findCallerDonor(caller);
      if (!donor || donation.donorId !== donor.id) {
        throw new ForbiddenException('You can only edit your own donations');
      }
    }

    if (donation.status !== 'CREATED' && donation.status !== 'PENDING_VERIFICATION') {
      throw new BadRequestException('Donation can only be edited before verification');
    }
    return this.donationsRepo.update(id, dto);
  }

  async listForDonor(userIdOrDonorId: string) {
    const donor = await this.prisma.donorProfile.findFirst({
      where: { OR: [{ id: userIdOrDonorId }, { userId: userIdOrDonorId }] },
    });
    if (!donor) return [];
    return this.donationsRepo.findByDonor(donor.id);
  }

  findAll() {
    return this.donationsRepo.findAll();
  }

  async getById(id: string) {
    const donation = await this.donationsRepo.findById(id);
    if (!donation) throw new NotFoundException('Donation not found');
    return donation;
  }

  /**
   * Ownership-scoped read: staff may read any donation; a donor may read only
   * their own. Prevents an authenticated user from enumerating other donors'
   * records via GET /donations/:id.
   */
  async getByIdForCaller(id: string, caller?: Caller) {
    const donation = await this.getById(id);

    if (this.isStaff(caller?.role)) return donation;

    if (caller?.role === 'DONOR') {
      const donor = await this.findCallerDonor(caller);
      if (donor && donation.donorId === donor.id) return donation;
    }

    throw new ForbiddenException('You do not have access to this donation');
  }

  listPendingVerification() {
    return this.donationsRepo.findPendingVerification();
  }

  async verify(donationId: string, dto: VerifyDonationDto) {
    const donation = await this.getById(donationId);

    if (dto.accept) {
      return this.prisma.$transaction(async (tx) => {
        // 1. Update donation status to ACCEPTED
        const updated = await tx.donation.update({
          where: { id: donationId },
          data: { status: 'ACCEPTED' },
        });

        // 2. Automatically add accepted food to Inventory
        let existingInv = await tx.inventoryItem.findUnique({ where: { donationId } });
        if (!existingInv) {
          existingInv = await tx.inventoryItem.create({
            data: {
              donationId: donation.id,
              ngoId: donation.ngoId,
              totalQuantity: donation.quantity,
              availableQuantity: donation.quantity,
              allocatedQuantity: 0,
              deliveredQuantity: 0,
              distributedQuantity: 0,
              remainingQuantity: donation.quantity,
              unit: donation.unit,
              expiryAt: donation.expiryAt,
              status: 'AVAILABLE',
            },
          });

          // 3. Record immutable RECEIVED inventory transaction
          await tx.inventoryTransaction.create({
            data: {
              inventoryItemId: existingInv.id,
              type: 'RECEIVED',
              quantity: donation.quantity,
              unit: donation.unit,
              note: `Donation accepted into central inventory. ${donation.foodName} (${donation.quantity} ${donation.unit})`,
            },
          });
        }

        // 4. Notify donor
        const donorUser = await tx.donorProfile.findUnique({
          where: { id: donation.donorId },
          include: { user: true },
        });
        if (donorUser) {
          await tx.notification.create({
            data: {
              userId: donorUser.userId,
              title: 'Donation Accepted!',
              message: `Your donation "${donation.foodName}" (${donation.quantity} ${donation.unit}) was verified and accepted into inventory.`,
              type: 'DONATION_ACCEPTED',
            },
          });
        }

        return { donation: updated, inventoryItem: existingInv };
      });
    } else {
      if (!dto.rejectionReason) {
        throw new BadRequestException('rejectionReason is required when rejecting a donation');
      }

      const updated = await this.donationsRepo.updateStatus(donationId, 'REJECTED', {
        rejectionReason: dto.rejectionReason,
      });

      // Notify donor of rejection
      const donorUser = await this.prisma.donorProfile.findUnique({
        where: { id: donation.donorId },
        include: { user: true },
      });
      if (donorUser) {
        await this.prisma.notification.create({
          data: {
            userId: donorUser.userId,
            title: 'Donation Not Accepted',
            message: `Your donation "${donation.foodName}" could not be accepted. Reason: ${dto.rejectionReason}`,
            type: 'DONATION_REJECTED',
          },
        });
      }

      return { donation: updated };
    }
  }

  async toggleUrgent(id: string, isUrgent: boolean) {
    const donation = await this.getById(id);
    const urgencyLevel = isUrgent ? 'URGENT' : 'NORMAL';
    return this.donationsRepo.updateStatus(id, donation.status, {
      isUrgent,
      urgencyLevel,
    });
  }
}

// FR3, FR4, FR5 — donation creation + NGO verification.
// BR1: only valid edible food accepted. BR2: expired food cannot be listed.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DonationsRepository } from './donations.repository';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';

@Injectable()
export class DonationsService {
  constructor(private donationsRepo: DonationsRepository) {}

  async create(donorId: string, ngoId: string, dto: CreateDonationDto) {
    if (new Date(dto.expiryAt) <= new Date()) {
      throw new BadRequestException('Expiry time must be in the future'); // BR2
    }
    const donation = await this.donationsRepo.create(donorId, ngoId, dto);
    return this.donationsRepo.updateStatus(donation.id, 'PENDING_VERIFICATION');
    // TODO: FR18 notify NGO staff that a new donation is awaiting review
  }

  async update(id: string, dto: UpdateDonationDto) {
    const donation = await this.getById(id);
    if (donation.status !== 'CREATED' && donation.status !== 'PENDING_VERIFICATION') {
      throw new BadRequestException('Donation can only be edited before verification');
    }
    return this.donationsRepo.update(id, dto);
  }

  listForDonor(donorId: string) {
    return this.donationsRepo.findByDonor(donorId);
  }

  async getById(id: string) {
    const donation = await this.donationsRepo.findById(id);
    if (!donation) throw new NotFoundException('Donation not found');
    return donation;
  }

  listPendingVerification() {
    return this.donationsRepo.findPendingVerification(); // FR4 NGO review queue
  }

  async verify(donationId: string, dto: VerifyDonationDto) {
    await this.getById(donationId);

    if (dto.accept) {
      await this.donationsRepo.updateStatus(donationId, 'ACCEPTED');
      // TODO: call LogisticsService.assignVolunteerToPickup(donationId) here (FR5/FR6)
    } else {
      if (!dto.rejectionReason) throw new BadRequestException('rejectionReason is required when rejecting');
      await this.donationsRepo.updateStatus(donationId, 'REJECTED', { rejectionReason: dto.rejectionReason });
    }
    // TODO: FR18 notify donor of the decision
    return { donationId, status: dto.accept ? 'ACCEPTED' : 'REJECTED' };
  }
}

// Keeps raw Prisma queries out of donations.service.ts.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { DonationStatus } from '@prisma/client';

@Injectable()
export class DonationsRepository {
  constructor(private prisma: PrismaService) {}

  create(donorId: string, ngoId: string, dto: CreateDonationDto) {
    return this.prisma.donation.create({
      data: {
        donorId,
        ngoId,
        foodName: dto.foodName,
        category: dto.category,
        quantity: dto.quantity,
        unit: dto.unit,
        foodType: dto.foodType,
        preparedAt: dto.preparedAt ? new Date(dto.preparedAt) : undefined,
        availableFrom: new Date(dto.availableFrom),
        expiryAt: new Date(dto.expiryAt),
        pickupAddress: dto.pickupAddress,
        pickupLat: dto.pickupLat,
        pickupLng: dto.pickupLng,
        notes: dto.notes,
      },
    });
  }

  update(id: string, dto: UpdateDonationDto) {
    return this.prisma.donation.update({
      where: { id },
      data: {
        ...dto,
        availableFrom: dto.availableFrom ? new Date(dto.availableFrom) : undefined,
        expiryAt: dto.expiryAt ? new Date(dto.expiryAt) : undefined,
        preparedAt: dto.preparedAt ? new Date(dto.preparedAt) : undefined,
      },
    });
  }

  updateStatus(id: string, status: DonationStatus, extra?: { rejectionReason?: string }) {
    return this.prisma.donation.update({ where: { id }, data: { status, ...extra } });
  }

  findById(id: string) {
    return this.prisma.donation.findUnique({ where: { id }, include: { images: true } });
  }

  findByDonor(donorId: string) {
    return this.prisma.donation.findMany({ where: { donorId }, orderBy: { createdAt: 'desc' } });
  }

  findPendingVerification() {
    return this.prisma.donation.findMany({ where: { status: 'PENDING_VERIFICATION' } });
  }
}

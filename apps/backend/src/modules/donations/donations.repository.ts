import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';

@Injectable()
export class DonationsRepository {
  constructor(private prisma: PrismaService) {}

  async create(donorId: string, ngoId: string, dto: CreateDonationDto) {
    const imagesCreate = dto.imageUrls?.map((url) => ({ url })) || [];

    return this.prisma.donation.create({
      data: {
        donorId,
        ngoId,
        foodName: dto.foodName,
        category: dto.category,
        description: dto.description,
        quantity: dto.quantity,
        unit: dto.unit || 'MEALS',
        numberOfServings: dto.numberOfServings || Math.round(dto.quantity),
        foodType: dto.foodType || 'VEG',
        preparedAt: dto.preparedAt ? new Date(dto.preparedAt) : undefined,
        expiryAt: new Date(dto.expiryAt),
        pickupAddress: dto.pickupAddress,
        pickupAvailability: dto.availableFrom
          ? new Date(dto.availableFrom).toISOString()
          : dto.pickupAvailability || 'Available immediately',
        handlingInstructions: dto.handlingInstructions || 'REFRIGERATE',
        notes: dto.notes,
        isUrgent: dto.isUrgent || false,
        urgencyLevel: dto.urgencyLevel || (dto.isUrgent ? 'URGENT' : 'NORMAL'),
        status: 'PENDING_VERIFICATION',
        images: {
          create: imagesCreate,
        },
      },
      include: {
        images: true,
      },
    });
  }

  update(id: string, dto: UpdateDonationDto) {
    return this.prisma.donation.update({
      where: { id },
      data: {
        ...dto,
        expiryAt: dto.expiryAt ? new Date(dto.expiryAt) : undefined,
        preparedAt: dto.preparedAt ? new Date(dto.preparedAt) : undefined,
      },
      include: { images: true },
    });
  }

  updateStatus(id: string, status: string, extra?: { rejectionReason?: string; isUrgent?: boolean; urgencyLevel?: string }) {
    return this.prisma.donation.update({
      where: { id },
      data: { status, ...extra },
      include: { images: true, inventoryItem: true },
    });
  }

  findById(id: string) {
    return this.prisma.donation.findUnique({
      where: { id },
      include: {
        images: true,
        donor: { include: { user: true } },
        inventoryItem: {
          include: {
            transactions: true,
            allocations: {
              include: {
                organisation: true,
                delivery: {
                  include: {
                    volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
                    proofsOfDelivery: true,
                    distributionRecord: true,
                  },
                },
              },
            },
            publicListing: { include: { claims: true } },
          },
        },
      },
    });
  }

  findByDonor(donorId: string) {
    return this.prisma.donation.findMany({
      where: { donorId },
      include: { images: true, inventoryItem: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAll() {
    return this.prisma.donation.findMany({
      include: { images: true, donor: { include: { user: true } }, inventoryItem: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findPendingVerification() {
    return this.prisma.donation.findMany({
      where: { status: 'PENDING_VERIFICATION' },
      include: { images: true, donor: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}

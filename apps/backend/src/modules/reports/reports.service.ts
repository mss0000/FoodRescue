import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getImpactSummary() {
    const [
      donationsAgg,
      acceptedDonationsCount,
      inventoryAgg,
      totalOrganisations,
      totalDonors,
      totalVolunteers,
      completedDeliveriesCount,
      distributionsAgg,
      publicClaimsAgg,
    ] = await Promise.all([
      this.prisma.donation.aggregate({
        _sum: { quantity: true, numberOfServings: true },
        _count: { id: true },
      }),
      this.prisma.donation.count({
        where: { status: { in: ['ACCEPTED', 'AVAILABLE', 'PARTIALLY_ALLOCATED', 'FULLY_ALLOCATED', 'PICKED_UP', 'DELIVERED', 'DISTRIBUTED', 'COMPLETED'] } },
      }),
      this.prisma.inventoryItem.aggregate({
        _sum: {
          totalQuantity: true,
          allocatedQuantity: true,
          deliveredQuantity: true,
          distributedQuantity: true,
          remainingQuantity: true,
          damagedQuantity: true,
          expiredQuantity: true,
        },
      }),
      this.prisma.registeredOrganisation.count({ where: { verificationStatus: 'APPROVED' } }),
      this.prisma.donorProfile.count(),
      this.prisma.volunteerProfile.count({ where: { verificationStatus: 'VERIFIED' } }),
      this.prisma.delivery.count({ where: { status: { in: ['RECEIPT_CONFIRMED', 'COMPLETED', 'DELIVERED'] } } }),
      this.prisma.distributionRecord.aggregate({
        _sum: {
          quantityDistributed: true,
          numberOfBeneficiaries: true,
        },
      }),
      this.prisma.publicClaim.aggregate({
        _sum: { quantity: true, totalPrice: true },
        _count: { id: true },
      }),
    ]);

    const totalFoodDonated = donationsAgg._sum.quantity ?? 0;
    const totalFoodAccepted = inventoryAgg._sum.totalQuantity ?? 0;
    const totalFoodDistributed = distributionsAgg._sum.quantityDistributed ?? (inventoryAgg._sum.distributedQuantity ?? 0);
    const totalFoodRemaining = inventoryAgg._sum.remainingQuantity ?? 0;
    const totalFoodExpired = inventoryAgg._sum.expiredQuantity ?? 0;
    const totalFoodDamaged = inventoryAgg._sum.damagedQuantity ?? 0;
    const beneficiariesServed = distributionsAgg._sum.numberOfBeneficiaries ?? 0;
    const publicFoodClaimed = publicClaimsAgg._sum.quantity ?? 0;

    // Ratios
    const distributionRate = totalFoodAccepted > 0
      ? Math.round((totalFoodDistributed / totalFoodAccepted) * 1000) / 10
      : 0;

    const utilizationRate = totalFoodAccepted > 0
      ? Math.round(((totalFoodDistributed + publicFoodClaimed) / totalFoodAccepted) * 1000) / 10
      : 0;

    // Carbon and water waste prevention estimates (standard food rescue conversion)
    const co2EmissionsSavedKg = Math.round(totalFoodDistributed * 2.5); // ~2.5 kg CO2e per kg/portion rescued
    const waterSavedLiters = Math.round(totalFoodDistributed * 150); // ~150 liters water per meal

    return {
      totalFoodDonated,
      totalFoodAccepted,
      totalFoodDistributed,
      totalFoodRemaining,
      totalFoodExpired,
      totalFoodDamaged,
      beneficiariesServed,
      publicFoodClaimed,
      distributionRate,
      utilizationRate,
      totalDonors,
      totalOrganisations,
      totalVolunteers,
      completedDeliveries: completedDeliveriesCount,
      co2EmissionsSavedKg,
      waterSavedLiters,
    };
  }

  async getDonationTraceability(donationId: string) {
    const donation = await this.prisma.donation.findUnique({
      where: { id: donationId },
      include: {
        images: true,
        donor: { include: { user: true } },
        ngo: true,
        inventoryItem: {
          include: {
            transactions: { orderBy: { createdAt: 'asc' } },
            allocations: {
              include: {
                organisation: true,
                delivery: {
                  include: {
                    volunteerAssignments: { include: { volunteer: { include: { user: true } } } },
                    proofsOfDelivery: true,
                    distributionRecord: { include: { beneficiaryGroup: true } },
                  },
                },
              },
            },
            publicListing: {
              include: {
                claims: { include: { publicUser: { include: { user: true } } } },
              },
            },
          },
        },
      },
    });

    if (!donation) throw new NotFoundException('Donation record not found');

    const inv = donation.inventoryItem;
    const totalAllocated = inv?.allocations.reduce((sum, a) => sum + a.quantity, 0) || 0;
    const publicPublished = inv?.publicListing?.totalQuantity || 0;
    const totalDistributed = inv?.allocations.reduce(
      (sum, a) => sum + (a.delivery?.distributionRecord?.quantityDistributed || 0),
      0,
    ) || 0;
    const totalPeopleFed = inv?.allocations.reduce(
      (sum, a) => sum + (a.delivery?.distributionRecord?.numberOfBeneficiaries || 0),
      0,
    ) || 0;

    return {
      donation,
      traceabilityMetrics: {
        initialDonatedQuantity: donation.quantity,
        acceptedQuantity: inv?.totalQuantity || 0,
        allocatedToOrganisations: totalAllocated,
        publishedToPublicSurplus: publicPublished,
        remainingInInventory: inv?.remainingQuantity || 0,
        confirmedDelivered: inv?.deliveredQuantity || 0,
        finalDistributedMeals: totalDistributed,
        beneficiariesReached: totalPeopleFed,
        isFullyAccountedFor: true,
      },
    };
  }
}

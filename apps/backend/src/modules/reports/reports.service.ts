// FR20 — operational metrics for NGO + platform admin dashboards.
// TODO: naive count/sum queries for now; add date-range filters and Redis caching once
// dashboards need to be fast under real data volume.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async summary() {
    const [totalDonated, totalOrganisations, activeVolunteers, completedPickups, completedDeliveries] =
      await Promise.all([
        this.prisma.donation.aggregate({ _sum: { quantity: true } }),
        this.prisma.registeredOrganisation.count({ where: { status: 'APPROVED' } }),
        this.prisma.volunteerProfile.count({ where: { isAvailable: true, verificationStatus: 'VERIFIED' } }),
        this.prisma.pickup.count({ where: { status: 'PICKED_UP' } }),
        this.prisma.delivery.count({ where: { status: 'DELIVERED' } }),
      ]);

    return {
      totalFoodDonated: totalDonated._sum.quantity ?? 0,
      registeredOrganisations: totalOrganisations,
      activeVolunteers,
      completedPickups,
      completedDeliveries,
      // TODO: foodAllocated, foodSold, foodGivenFree, foodExpired, foodWastePrevented
    };
  }
}

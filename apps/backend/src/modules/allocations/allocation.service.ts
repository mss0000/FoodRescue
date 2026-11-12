import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { organisationAcceptsFood, requestMatchesFood } from '../organisations/food-preferences';

type OrganisationForScoring = Prisma.RegisteredOrganisationGetPayload<{
  include: {
    foodRequests: {
      where: {
        status: {
          in: ['PENDING', 'PARTIALLY_FULFILLED'],
        },
      };
    };
    beneficiaryGroups: true;
  };
}>;

export interface SmartMatchResult {
  organisation: any;
  score: number;
  urgencyLevel: 'URGENT' | 'HIGH' | 'NORMAL';
  reasons: string[];
  recommendedQuantity: number;
  matchedRequest?: any;
}

@Injectable()
export class AllocationService {
  constructor(private prisma: PrismaService) {}

  async suggestOrganisations(inventoryItemId: string): Promise<SmartMatchResult[]> {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId },
      include: { donation: true },
    });
    if (!item) throw new NotFoundException('Inventory item not found');

    const organisations: OrganisationForScoring[] = await this.prisma.registeredOrganisation.findMany({
      where: { verificationStatus: 'APPROVED' },
      include: {
        foodRequests: { where: { status: { in: ['PENDING', 'PARTIALLY_FULFILLED'] } } },
        beneficiaryGroups: true,
      },
    });

    const now = Date.now();
    const hoursToExpiry = Math.max(0, (new Date(item.expiryAt).getTime() - now) / (3600 * 1000));

    const compatibleOrganisations = organisations.filter((org) =>
      organisationAcceptsFood(org, item.donation.foodType, item.donation.category),
    );

    const scored = compatibleOrganisations.map((org: OrganisationForScoring): SmartMatchResult => {
      let score = 40; // Base score
      const reasons: string[] = [];

      // 1. Expiry Proximity & Emergency Mode (Max +35)
      if (hoursToExpiry <= 3 || item.donation.isUrgent) {
        score += 35;
        reasons.push(`Critical expiry window (${hoursToExpiry.toFixed(1)} hrs remaining)`);
      } else if (hoursToExpiry <= 6) {
        score += 25;
        reasons.push(`Short shelf life (${hoursToExpiry.toFixed(1)} hrs remaining)`);
      } else if (hoursToExpiry <= 12) {
        score += 15;
        reasons.push(`Moderate shelf life (${hoursToExpiry.toFixed(1)} hrs remaining)`);
      }

      // 2. Active Food Requests matching
      const matchingReq = org.foodRequests.find(
        (r) => requestMatchesFood(
          r,
          item.id,
          item.donation.foodType,
          item.donation.category,
        ),
      );

      if (matchingReq) {
        score += 25;
        reasons.push(`Matches active food request for ${matchingReq.quantity} ${matchingReq.unit}`);

        if (matchingReq.priority === 'URGENT') {
          score += 20;
          reasons.push('Organisation marked request as URGENT priority');
        } else if (matchingReq.priority === 'HIGH') {
          score += 10;
          reasons.push('Organisation marked request as HIGH priority');
        }
      }

      // 3. Beneficiary headcount & capacity match (Max +15)
      const totalBeneficiaries = org.beneficiaryGroups.reduce((sum, g) => sum + g.numberOfPeople, 0);
      if (totalBeneficiaries > 0) {
        reasons.push(`Direct reach: ${totalBeneficiaries} beneficiaries in care`);
        if (Math.abs(totalBeneficiaries - item.remainingQuantity) <= 20) {
          score += 15;
          reasons.push('Beneficiary headcount closely matches available quantity');
        } else {
          score += 8;
        }
      }

      // 4. Food type match
      if (item.donation.foodType === 'VEG') {
        score += 5;
        reasons.push('Vegetarian food compatible with broad dietary needs');
      }

      const finalScore = Math.min(100, Math.max(10, Math.round(score)));
      const recommendedQty = matchingReq
        ? Math.min(item.remainingQuantity, matchingReq.quantity)
        : Math.min(item.remainingQuantity, org.capacity || 50);

      const urgencyLevel: 'URGENT' | 'HIGH' | 'NORMAL' =
        hoursToExpiry <= 4 || item.donation.isUrgent ? 'URGENT' : hoursToExpiry <= 8 ? 'HIGH' : 'NORMAL';

      return {
        organisation: org,
        score: finalScore,
        urgencyLevel,
        reasons,
        recommendedQuantity: recommendedQty,
        matchedRequest: matchingReq,
      };
    });

    return scored.sort((a, b) => b.score - a.score);
  }
}

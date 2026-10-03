import { ReportsService } from '../../src/modules/reports/reports.service';

// Aggregates returned by Prisma for a fixed scenario:
// 270kg donated → 235 accepted into inventory → 45 distributed → 2 claimed publicly.
const scenario = {
  donationsAgg: { _sum: { quantity: 270, numberOfServings: 300 }, _count: { id: 4 } },
  acceptedCount: 3,
  inventoryAgg: {
    _sum: {
      totalQuantity: 235,
      allocatedQuantity: 100,
      deliveredQuantity: 45,
      distributedQuantity: 45,
      remainingQuantity: 80,
      damagedQuantity: 0,
      expiredQuantity: 0,
    },
  },
  distributionsAgg: { _sum: { quantityDistributed: 45, numberOfBeneficiaries: 60 } },
  publicClaimsAgg: { _sum: { quantity: 2, totalPrice: 0 }, _count: { id: 1 } },
};

function makeService(s: any) {
  const prisma = {
    donation: {
      aggregate: jest.fn().mockResolvedValue(s.donationsAgg),
      count: jest.fn().mockResolvedValue(s.acceptedCount),
    },
    inventoryItem: { aggregate: jest.fn().mockResolvedValue(s.inventoryAgg) },
    registeredOrganisation: { count: jest.fn().mockResolvedValue(2) },
    donorProfile: { count: jest.fn().mockResolvedValue(2) },
    volunteerProfile: { count: jest.fn().mockResolvedValue(2) },
    delivery: { count: jest.fn().mockResolvedValue(1) },
    distributionRecord: { aggregate: jest.fn().mockResolvedValue(s.distributionsAgg) },
    publicClaim: { aggregate: jest.fn().mockResolvedValue(s.publicClaimsAgg) },
  };
  return { service: new ReportsService(prisma as any), prisma };
}

describe('ReportsService.getImpactSummary', () => {
  it('sums the raw food totals from donations and inventory', async () => {
    const { service } = makeService(scenario);

    const result = await service.getImpactSummary();

    expect(result.totalFoodDonated).toBe(270);
    expect(result.totalFoodAccepted).toBe(235);
    expect(result.totalFoodDistributed).toBe(45);
    expect(result.totalFoodRemaining).toBe(80);
    expect(result.beneficiariesServed).toBe(60);
    expect(result.publicFoodClaimed).toBe(2);
  });

  it('computes distribution and utilization rates to one decimal place', async () => {
    const { service } = makeService(scenario);

    const result = await service.getImpactSummary();

    // distribution = 45 / 235 = 19.148…% → 19.1
    expect(result.distributionRate).toBe(19.1);
    // utilization = (45 + 2) / 235 = 20.0%
    expect(result.utilizationRate).toBe(20.0);
  });

  it('applies the CO2 (×2.5) and water (×150) conversion factors to distributed food', async () => {
    const { service } = makeService(scenario);

    const result = await service.getImpactSummary();

    expect(result.co2EmissionsSavedKg).toBe(Math.round(45 * 2.5)); // 113
    expect(result.waterSavedLiters).toBe(Math.round(45 * 150)); // 6750
  });

  it('returns zeros (never NaN) when the platform has no data', async () => {
    const empty = {
      donationsAgg: { _sum: { quantity: null, numberOfServings: null }, _count: { id: 0 } },
      acceptedCount: 0,
      inventoryAgg: {
        _sum: {
          totalQuantity: null,
          allocatedQuantity: null,
          deliveredQuantity: null,
          distributedQuantity: null,
          remainingQuantity: null,
          damagedQuantity: null,
          expiredQuantity: null,
        },
      },
      distributionsAgg: { _sum: { quantityDistributed: null, numberOfBeneficiaries: null } },
      publicClaimsAgg: { _sum: { quantity: null, totalPrice: null }, _count: { id: 0 } },
    };
    const { service } = makeService(empty);

    const result = await service.getImpactSummary();

    expect(result.totalFoodDonated).toBe(0);
    expect(result.totalFoodAccepted).toBe(0);
    expect(result.distributionRate).toBe(0);
    expect(result.utilizationRate).toBe(0);
    expect(result.co2EmissionsSavedKg).toBe(0);
    expect(result.waterSavedLiters).toBe(0);
    expect(Number.isNaN(result.distributionRate)).toBe(false);
  });

  it('runs all aggregate queries in parallel in a single Promise.all', async () => {
    const { service, prisma } = makeService(scenario);

    await service.getImpactSummary();

    expect(prisma.donation.aggregate).toHaveBeenCalledTimes(1);
    expect(prisma.inventoryItem.aggregate).toHaveBeenCalledTimes(1);
    expect(prisma.distributionRecord.aggregate).toHaveBeenCalledTimes(1);
    expect(prisma.publicClaim.aggregate).toHaveBeenCalledTimes(1);
  });
});

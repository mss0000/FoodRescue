// FR10 — the ALLOCATION ENGINE: scoring/ranking which organisation(s) should receive a
// given inventory item. Kept separate from allocations.service.ts (which owns CRUD +
// transactional writes) so the scoring algorithm can evolve independently.
//
// Scoring inputs per SRS FR10: current requirement, capacity, food compatibility,
// distance, urgency, expiry time, historical allocation, available quantity.
//
// TODO: implement real weighted scoring. This stub just returns APPROVED orgs with
// score 0 so the manual-selection allocation flow can be built/tested first.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AllocationService {
  constructor(private prisma: PrismaService) {}

  async suggestOrganisations(inventoryItemId: string) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
    if (!item) return [];

    const candidates = await this.prisma.registeredOrganisation.findMany({
      where: { status: 'APPROVED' },
      include: { requirements: true },
    });

    // TODO: weighted scoring — distance (needs geo columns), urgency (requirement.priority),
    // expiry proximity (item.expiryAt), capacity vs quantity, historical allocation volume.
    return candidates.map((org) => ({ organisation: org, score: 0 }));
  }
}

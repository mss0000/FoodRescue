// FR12 — delivery lifecycle, created once an allocation exists.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';

@Injectable()
export class DeliveryService {
  constructor(private prisma: PrismaService) {}

  // Call from allocations.service.ts right after a FoodAllocation is created.
  create(allocationId: string, organisationId: string) {
    return this.prisma.delivery.create({ data: { allocationId, organisationId, status: 'ASSIGNED' } });
  }

  assignVolunteer(deliveryId: string, volunteerId: string) {
    return this.prisma.volunteerAssignment.create({ data: { volunteerId, deliveryId } });
  }

  // FR12 — ASSIGNED -> ACCEPTED -> EN_ROUTE -> ARRIVED -> DELIVERED
  async updateStatus(deliveryId: string, dto: UpdateDeliveryStatusDto) {
    const data: any = { status: dto.status };
    if (dto.proofUrl) data.proofUrl = dto.proofUrl;
    if (dto.status === 'DELIVERED') data.completedAt = new Date();

    const delivery = await this.prisma.delivery.update({ where: { id: deliveryId }, data });
    // TODO: BR8 — separate "confirm receipt" action from ORG_REPRESENTATIVE side, sets
    // receiptConfirmedAt and creates the DistributionRecord (FR16).
    return delivery;
  }

  confirmReceipt(deliveryId: string) {
    // BR8 — every delivery requires receipt confirmation from the organisation.
    return this.prisma.delivery.update({ where: { id: deliveryId }, data: { receiptConfirmedAt: new Date() } });
    // TODO: chain into DistributionsService.recordForDelivery() once distributions module
    // is imported here (or emit an event and let distributions module listen).
  }
}

// FR6 (volunteer assignment) + FR7 (pickup lifecycle).
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdatePickupStatusDto } from './dto/update-pickup-status.dto';

@Injectable()
export class PickupService {
  constructor(private prisma: PrismaService) {}

  // FR6 — naive nearest/first-available pick. Replace with real scoring (distance,
  // availability, vehicle capacity, workload, urgency, ETA) per SRS FR6.
  async assignVolunteer(donationId: string) {
    const donation = await this.prisma.donation.findUnique({ where: { id: donationId } });
    if (!donation) throw new NotFoundException('Donation not found');

    const volunteer = await this.prisma.volunteerProfile.findFirst({
      where: { isAvailable: true, verificationStatus: 'VERIFIED' }, // BR5
    });
    if (!volunteer) throw new NotFoundException('No available verified volunteer');

    const pickup = await this.prisma.pickup.create({ data: { donationId, status: 'ASSIGNED' } });
    const assignment = await this.prisma.volunteerAssignment.create({
      data: { volunteerId: volunteer.id, pickupId: pickup.id },
    });

    // TODO: FR6 — support splitting a large donation across multiple volunteers
    // (multiple VolunteerAssignment rows against the same pickup with assignedQuantity)
    // TODO: FR18 — notify volunteer (PICKUP_ASSIGNED)
    return { pickup, assignment };
  }

  // FR7 — ASSIGNED -> ACCEPTED -> EN_ROUTE -> ARRIVED -> PICKED_UP
  async updateStatus(pickupId: string, dto: UpdatePickupStatusDto) {
    const data: any = { status: dto.status };
    if (dto.quantityCollected !== undefined) data.quantityCollected = dto.quantityCollected;
    if (dto.proofUrl) data.proofUrl = dto.proofUrl;
    if (dto.status === 'PICKED_UP') data.completedAt = new Date();

    const pickup = await this.prisma.pickup.update({ where: { id: pickupId }, data });

    // TODO: when status becomes PICKED_UP, call InventoryService.receiveFromDonation()
    // (FR8) and progress Donation.status through RECEIVED_BY_NGO -> IN_INVENTORY.
    return pickup;
  }
}

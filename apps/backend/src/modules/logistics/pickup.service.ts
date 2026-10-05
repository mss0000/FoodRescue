import { Injectable } from '@nestjs/common';
import { DeliveryService } from './delivery.service';

@Injectable()
export class PickupService {
  constructor(private deliveryService: DeliveryService) {}

  assignVolunteer(deliveryId: string, volunteerId: string) {
    return this.deliveryService.assignVolunteer(deliveryId, volunteerId);
  }

  updateStatus(deliveryId: string, status: string, notes?: string, caller?: {
    id?: string;
    userId?: string;
    role?: string;
  }) {
    return this.deliveryService.updateStatus(deliveryId, status, notes, caller);
  }
}

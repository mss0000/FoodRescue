// Thin orchestrator over PickupService + DeliveryService — controller talks to this,
// this delegates. Keeps the two lifecycles independently testable while still exposing
// one surface if you want to coordinate cross-cutting logic (e.g. shared notifications).
import { Injectable } from '@nestjs/common';
import { PickupService } from './pickup.service';
import { DeliveryService } from './delivery.service';

@Injectable()
export class LogisticsService {
  constructor(
    public pickups: PickupService,
    public deliveries: DeliveryService,
  ) {}
}

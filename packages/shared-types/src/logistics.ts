import { PickupStatus, DeliveryStatus } from './enums';

export interface Pickup {
  id: string;
  donationId: string;
  status: PickupStatus;
  quantityCollected?: number;
  proofUrl?: string;
}

export interface Delivery {
  id: string;
  allocationId: string;
  organisationId: string;
  status: DeliveryStatus;
  proofUrl?: string;
  receiptConfirmedAt?: string;
}

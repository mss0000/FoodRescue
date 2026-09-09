import { ListingMode } from './enums';

export interface PublicListing {
  id: string;
  mode: ListingMode;
  pricePerUnit?: number;
  quantity: number;
  availableUntil: string;
  maxPerUser?: number;
}

export interface PublicClaim {
  id: string;
  listingId: string;
  quantity: number;
  status: 'RESERVED' | 'PICKED_UP' | 'CANCELLED' | 'EXPIRED';
}

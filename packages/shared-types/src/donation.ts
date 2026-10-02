import { FoodType, DonationStatus } from './enums';

export interface Donation {
  id: string;
  foodName: string;
  category: string;
  quantity: number;
  unit: string;
  foodType: FoodType;
  availableFrom: string;
  expiryAt: string;
  pickupAddress: string;
  status: DonationStatus;
  rejectionReason?: string;
}

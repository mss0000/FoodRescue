import { OrderStatus } from './enums';

export interface PublicOrder {
  id: string;
  listingId: string;
  quantity: number;
  totalPrice: number;
  status: OrderStatus;
  pickedUpAt?: string;
}

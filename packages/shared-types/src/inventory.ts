export interface InventoryItem {
  id: string;
  totalQuantity: number;
  allocatedQuantity: number;
  deliveredQuantity: number;
  remainingQuantity: number;
  expiryAt: string;
}

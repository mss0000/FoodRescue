// Matches backend modules/marketplace/marketplace.controller.ts.
import { apiClient } from './api-client';

export const marketplaceService = {
  browse: () => apiClient.get('/marketplace/listings').then((r) => r.data),
  publish: (payload: {
    inventoryItemId: string;
    mode: 'FREE' | 'LOW_COST';
    pricePerUnit?: number;
    quantity: number;
    availableUntil: string;
    maxPerUser?: number;
  }) => apiClient.post('/marketplace/listings', payload).then((r) => r.data),
  claim: (listingId: string, quantity: number) =>
    apiClient.post('/marketplace/claims', { listingId, quantity }).then((r) => r.data),
  order: (listingId: string, quantity: number) =>
    apiClient.post('/marketplace/orders', { listingId, quantity }).then((r) => r.data),
};

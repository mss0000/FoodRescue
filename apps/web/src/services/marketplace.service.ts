// Matches backend modules/marketplace/marketplace.controller.ts.
import { apiClient } from './api-client';

export const marketplaceService = {
  browse: () => apiClient.get('/public-listings').then((r) => r.data),
  publish: (payload: {
    inventoryItemId: string;
    title: string;
    description?: string;
    category?: string;
    mode: 'FREE' | 'LOW_COST';
    pricePerUnit?: number;
    quantity: number;
    availableUntil: string;
    pickupAddress?: string;
    pickupInstructions?: string;
    maxPerUser?: number;
  }) => apiClient.post('/public-listings', payload).then((r) => r.data),
  claim: (listingId: string, quantity: number) =>
    apiClient.post(`/public-listings/${listingId}/claim`, { quantity }).then((r) => r.data),
  order: (listingId: string, quantity: number) =>
    apiClient.post(`/public-listings/${listingId}/claim`, { quantity }).then((r) => r.data),
};

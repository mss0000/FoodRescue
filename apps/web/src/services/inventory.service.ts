// Matches backend modules/inventory/inventory.controller.ts.
import { apiClient } from './api-client';

export const inventoryService = {
  listAvailable: () => apiClient.get('/inventory').then((r) => r.data),
  listExpiringWithin: (minutes: number) =>
    apiClient.get('/inventory', { params: { expiringWithinMinutes: minutes } }).then((r) => r.data),
  getOne: (id: string) => apiClient.get(`/inventory/${id}`).then((r) => r.data),
};

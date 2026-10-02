// Matches backend modules/logistics/logistics.controller.ts.
import { apiClient } from './api-client';

export const logisticsService = {
  assignPickup: (donationId: string) => apiClient.post(`/logistics/pickups/${donationId}/assign`).then((r) => r.data),
  updatePickupStatus: (pickupId: string, status: string, extra?: { quantityCollected?: number; proofUrl?: string }) =>
    apiClient.patch(`/logistics/pickups/${pickupId}/status`, { status, ...extra }).then((r) => r.data),
  createDelivery: (allocationId: string, organisationId: string) =>
    apiClient.post(`/logistics/deliveries/${allocationId}`, { organisationId }).then((r) => r.data),
  assignDelivery: (deliveryId: string, volunteerId: string) =>
    apiClient.post(`/logistics/deliveries/${deliveryId}/assign`, { volunteerId }).then((r) => r.data),
  updateDeliveryStatus: (deliveryId: string, status: string, proofUrl?: string) =>
    apiClient.patch(`/logistics/deliveries/${deliveryId}/status`, { status, proofUrl }).then((r) => r.data),
  confirmReceipt: (deliveryId: string) =>
    apiClient.patch(`/logistics/deliveries/${deliveryId}/confirm-receipt`).then((r) => r.data),
};

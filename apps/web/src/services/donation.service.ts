// Matches backend modules/donations/donations.controller.ts.
import { apiClient } from './api-client';

export interface CreateDonationPayload {
  foodName: string;
  category: string;
  quantity: number;
  unit: string;
  foodType: 'VEG' | 'NON_VEG';
  description?: string;
  numberOfServings?: number;
  availableFrom: string;
  expiryAt: string;
  pickupAddress: string;
  pickupInstructions?: string;
  handlingInstructions?: string;
  isUrgent?: boolean;
  imageUrls?: string[];
  pickupLat?: number;
  pickupLng?: number;
  notes?: string;
}

export const donationService = {
  create: (payload: CreateDonationPayload) => apiClient.post('/donations', payload).then((r) => r.data),
  update: (id: string, payload: Partial<CreateDonationPayload>) =>
    apiClient.patch(`/donations/${id}`, payload).then((r) => r.data),
  listMine: () => apiClient.get('/donations/mine').then((r) => r.data),
  getOne: (id: string) => apiClient.get(`/donations/${id}`).then((r) => r.data),
  pendingQueue: () => apiClient.get('/donations/queue/pending').then((r) => r.data),
  verify: (id: string, accept: boolean, rejectionReason?: string) =>
    apiClient.patch(`/donations/${id}/verify`, { accept, rejectionReason }).then((r) => r.data),
};

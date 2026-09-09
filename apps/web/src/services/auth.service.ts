// Matches backend modules/auth/auth.controller.ts.
import { apiClient } from './api-client';

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string; // TODO: import UserRole from packages/shared-types instead of a raw string
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export const authService = {
  register: (payload: RegisterPayload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload: LoginPayload) => apiClient.post('/auth/login', payload).then((r) => r.data),
};

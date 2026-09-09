// TODO: replace with context-based auth (app/providers.tsx) that decodes the JWT for
// role/id app-wide instead of re-reading localStorage in every component.
import { useState } from 'react';
import { authService, LoginPayload, RegisterPayload } from '../services/auth.service';

export function useAuth() {
  const [loading, setLoading] = useState(false);

  const login = async (payload: LoginPayload) => {
    setLoading(true);
    try {
      const { accessToken, user } = await authService.login(payload);
      localStorage.setItem('sp_token', accessToken);
      return user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setLoading(true);
    try {
      const { accessToken, user } = await authService.register(payload);
      localStorage.setItem('sp_token', accessToken);
      return user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => localStorage.removeItem('sp_token');

  return { login, register, logout, loading };
}

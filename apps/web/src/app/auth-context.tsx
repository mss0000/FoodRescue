import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient } from '../services/api-client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'DONOR' | 'CENTRAL_NGO' | 'REGISTERED_ORGANISATION' | 'VOLUNTEER' | 'PUBLIC_USER' | 'PLATFORM_ADMIN';
  status: string;
  donorProfile?: any;
  organisation?: any;
  volunteerProfile?: any;
  publicUserProfile?: any;
  ngoStaffProfile?: any;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('sp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sp_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sp_token')));

  useEffect(() => {
    if (token) {
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete apiClient.defaults.headers.common['Authorization'];
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    apiClient.get('/auth/me')
      .then((response) => {
        if (cancelled) return;
        setUser(response.data);
        localStorage.setItem('sp_user', JSON.stringify(response.data));
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem('sp_token');
          localStorage.removeItem('sp_user');
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (newToken: string, newUser: AuthUser) => {
    localStorage.setItem('sp_token', newToken);
    localStorage.setItem('sp_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('sp_user', JSON.stringify(res.data));
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        logout();
      } else {
        throw error;
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

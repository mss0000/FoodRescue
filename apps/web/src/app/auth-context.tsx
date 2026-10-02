import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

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
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  quickLogin: (role: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('sp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sp_token'));
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoModeState] = useState<boolean>(() => {
    const saved = localStorage.getItem('sp_demo_mode');
    return import.meta.env.VITE_ENABLE_DEMO_MODE === 'true' && saved === 'true';
  });

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const setDemoMode = (val: boolean) => {
    localStorage.setItem('sp_demo_mode', String(val));
    setDemoModeState(val);
  };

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
    try {
      const res = await axios.get('http://localhost:3000/api/auth/me');
      setUser(res.data);
      localStorage.setItem('sp_user', JSON.stringify(res.data));
    } catch {
      // Keep existing user if server offline
    }
  };

  const quickLogin = async (role: string) => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3000/api/auth/quick-login', { role });
      login(res.data.accessToken, res.data.user);
    } catch (err: any) {
      console.error('Quick login failed, using fallback demo account', err);
      const demoAccounts: Record<string, AuthUser> = {
        DONOR: {
          id: 'demo-donor-1',
          name: 'Chef Antonio Rossi',
          email: 'donor@bistro.com',
          role: 'DONOR',
          status: 'ACTIVE',
          donorProfile: { organizationName: 'Green Garden Bistro', donorType: 'RESTAURANT' },
        },
        CENTRAL_NGO: {
          id: 'demo-ngo-1',
          name: 'Marcus Sterling (NGO Lead)',
          email: 'ngo@shareplate.org',
          role: 'CENTRAL_NGO',
          status: 'ACTIVE',
        },
        REGISTERED_ORGANISATION: {
          id: 'demo-org-1',
          name: 'Sister Mary Teresa',
          email: 'org@sunshine.org',
          role: 'REGISTERED_ORGANISATION',
          status: 'ACTIVE',
          organisation: { name: "Sunshine Children's Home", capacity: 65, verificationStatus: 'APPROVED' },
        },
        VOLUNTEER: {
          id: 'demo-vol-1',
          name: 'Alex Rivera',
          email: 'volunteer@rivera.com',
          role: 'VOLUNTEER',
          status: 'ACTIVE',
          volunteerProfile: { vehicleType: 'VAN', isAvailable: true, verificationStatus: 'VERIFIED' },
        },
        PUBLIC_USER: {
          id: 'demo-pub-1',
          name: 'Elena Gomez',
          email: 'public@user.com',
          role: 'PUBLIC_USER',
          status: 'ACTIVE',
        },
        PLATFORM_ADMIN: {
          id: 'demo-admin-1',
          name: 'Sarah Jenkins (Admin)',
          email: 'admin@shareplate.org',
          role: 'PLATFORM_ADMIN',
          status: 'ACTIVE',
        },
      };

      const fallbackUser = demoAccounts[role] || demoAccounts.CENTRAL_NGO;
      login('mock-demo-jwt-token', fallbackUser);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, demoMode, setDemoMode, login, logout, quickLogin, refreshUser }}>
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

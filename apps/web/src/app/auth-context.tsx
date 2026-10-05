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
  demoModeAvailable: boolean;
  setDemoMode: (val: boolean) => void;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  quickLogin: (role: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Demo mode powers the 1-click role switcher and the fabricated demo dataset.
// It is available in local development by default and must be switched off
// explicitly for real deployments:
//   VITE_ENABLE_DEMO_MODE="true"  → always available
//   VITE_ENABLE_DEMO_MODE="false" → never available (production)
//   unset                         → available in `vite dev`, hidden in production builds
// Treating "unset" as available (in dev) means a missing apps/web/.env no longer silently
// disables the demo experience.
export const DEMO_MODE_AVAILABLE =
  import.meta.env.VITE_ENABLE_DEMO_MODE === 'true' ||
  (import.meta.env.VITE_ENABLE_DEMO_MODE !== 'false' && Boolean(import.meta.env.DEV));

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('sp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sp_token'));
  const [loading, setLoading] = useState(false);
  // Demo mode is deliberately held in React state ONLY — never in localStorage.
  // Persisting it would leave a previous visitor's toggle in place after the
  // backend is restarted, so a fresh load always reverts to the demo default.
  const [demoMode, setDemoModeState] = useState<boolean>(DEMO_MODE_AVAILABLE);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const setDemoMode = (val: boolean) => {
    if (val && !DEMO_MODE_AVAILABLE) return;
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
      // Picking a demo account ALWAYS implies demo mode: the operator asked for a
      // demonstration, so fabricated data is what they should see. Doing it here
      // (rather than per button) means the login page and the navbar switcher can
      // never drift apart.
      setDemoModeState(true);
      login(res.data.accessToken, res.data.user);
    } catch (err: any) {
      // Surface the real reason (demo auth disabled / database not seeded / backend down)
      // instead of silently pretending the user is signed in with a bogus token.
      const message = err?.response?.data?.message || 'Demo sign-in failed — is the backend running?';
      throw new Error(Array.isArray(message) ? message.join(', ') : String(message));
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
        demoMode,
        demoModeAvailable: DEMO_MODE_AVAILABLE,
        setDemoMode,
        login,
        logout,
        quickLogin,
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

import { FormEvent, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { ROLE_HOME } from '../../../lib/permissions';
import { HeartHandshake, Lock, Mail, LogIn } from 'lucide-react';
import { apiClient } from '../../../services/api-client';

const PORTAL_LABELS: Record<string, string> = {
  DONOR: 'Donor Portal',
  CENTRAL_NGO: 'NGO Control Hub',
  REGISTERED_ORGANISATION: 'Organisation Portal',
  VOLUNTEER: 'Volunteer Portal',
  PLATFORM_ADMIN: 'Admin Portal',
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedPortal = searchParams.get('portal');
  const requestedPortalLabel = requestedPortal ? PORTAL_LABELS[requestedPortal] : undefined;
  const isAdminSignIn = requestedPortal === 'PLATFORM_ADMIN';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', {
        identifier: email,
        password,
      });
      if (requestedPortalLabel && res.data.user.role !== requestedPortal) {
        setError(`This account does not have access to the ${requestedPortalLabel}. Sign in with an account for that portal.`);
        return;
      }
      login(res.data.accessToken, res.data.user);
      navigate(ROLE_HOME[res.data.user.role] || '/');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Incorrect email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-10 space-y-4">
      {/* Main Login Card */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto shadow-md shadow-brand-500/20 mb-4">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-900">
            {requestedPortalLabel ? `Sign in to ${requestedPortalLabel}` : 'Welcome Back'}
          </h1>
          <p className="text-sm text-emerald-800 mt-1">
            {requestedPortalLabel ? 'Use an account authorized for this portal.' : 'Sign in to continue rescuing food.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              required
              placeholder="Email or phone"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {!isAdminSignIn && (
          <p className="text-center text-xs text-slate-500">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-brand-600 font-semibold hover:underline">
              Register
            </Link>
          </p>
        )}
        {!isAdminSignIn && (
          <p className="text-center text-xs text-slate-500">
            Having trouble signing in?{' '}
            <Link to="/password-reset" className="text-brand-600 font-semibold hover:underline">
              Request a password reset
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

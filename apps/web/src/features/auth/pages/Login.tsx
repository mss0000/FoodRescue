import { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { ROLE_HOME } from '../../../lib/permissions';
import { HeartHandshake, Lock, Mail, LogIn, Users, ChevronDown, ChevronUp } from 'lucide-react';
import axios from 'axios';

const DEMO_ACCOUNTS = [
  { role: 'CENTRAL_NGO',            email: 'ngo@shareplate.org',      name: 'Marcus Sterling (NGO Lead)',       emoji: '🏢' },
  { role: 'DONOR',                  email: 'donor@bistro.com',         name: 'Chef Antonio Rossi',               emoji: '👨‍🍳' },
  { role: 'REGISTERED_ORGANISATION',email: 'org@sunshine.org',         name: "Sister Mary Teresa",               emoji: '🏠' },
  { role: 'VOLUNTEER',              email: 'volunteer@rivera.com',     name: 'Alex Rivera',                      emoji: '🚚' },
  { role: 'PUBLIC_USER',            email: 'public@user.com',          name: 'Elena Gomez',                      emoji: '🛍️' },
  { role: 'PLATFORM_ADMIN',         email: 'admin@shareplate.org',     name: 'Sarah Jenkins',                    emoji: '🛡️' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const { login, demoMode, quickLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3000/api/auth/login', {
        identifier: email,
        password,
      });
      login(res.data.accessToken, res.data.user);
      navigate(ROLE_HOME[res.data.user.role] || '/');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Incorrect email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: string, accountEmail: string) => {
    setLoading(true);
    try {
      await quickLogin(role);
      navigate(ROLE_HOME[role] || '/');
    } catch {
      setError('Could not sign in to demo account. Is the backend running?');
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
          <h1 className="text-2xl font-extrabold text-brand-900">Sign in to SharePlate</h1>
          <p className="text-sm text-emerald-800 mt-1">
            Access your food rescue stakeholder portal.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">
              Email or Phone
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                required
                placeholder="e.g. donor@bistro.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="password"
                required
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
              />
            </div>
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

        <p className="text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:underline">
            Create one for free
          </Link>
        </p>
      </div>

      {/* Demo Accounts Collapsible */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
        <button
          onClick={() => setShowDemoAccounts(!showDemoAccounts)}
          className="w-full flex items-center justify-between px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
        >
          <span className="flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-600" />
            Try a demo account
            <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Password: password123
            </span>
          </span>
          {showDemoAccounts ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showDemoAccounts && (
          <div className="border-t border-slate-200 divide-y divide-slate-100">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                disabled={loading}
                onClick={() => handleQuickLogin(acc.role, acc.email)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-white transition text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{acc.emoji}</span>
                  <div>
                    <span className="text-xs font-semibold text-slate-900 block">{acc.name}</span>
                    <span className="text-[11px] text-slate-400">{acc.email}</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200 group-hover:bg-brand-100 transition">
                  {acc.role.replace(/_/g, ' ')}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

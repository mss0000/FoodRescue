import { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { ROLE_HOME } from '../../../lib/permissions';
import { UserPlus } from 'lucide-react';
import { apiClient } from '../../../services/api-client';

const ROLES = [
  { value: 'DONOR',                   label: ' Food Donor',                   hint: 'Restaurant, caterer, supermarket, or individual' },
  { value: 'PUBLIC_USER',             label: ' Public Citizen',                hint: 'Claim free or low-cost surplus food' },
];

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'DONOR',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', form);
      login(res.data.accessToken, res.data.user);
      navigate(ROLE_HOME[res.data.user.role] || '/');
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : (msg || 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const selectedRole = ROLES.find((r) => r.value === form.role);

  return (
    <div className="max-w-md mx-auto my-10">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto shadow-md shadow-brand-500/20 mb-4">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-900">Join SharePlate</h1>
          <p className="text-sm text-emerald-800 mt-1">
            Create an account to start rescuing food.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role selector */}
          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">
              I am a… *
            </label>
            <select
              value={form.role}
              onChange={set('role')}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition bg-white"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            {selectedRole && (
              <p className="text-[11px] text-emerald-700 mt-1">{selectedRole.hint}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">
              Full Name / Organisation Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Elena Gomez or Sunshine Children's Home"
              value={form.name}
              onChange={set('name')}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">
              Email Address *
            </label>
            <input
              type="text"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={set('email')}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-900 mb-1.5">
              Password *
            </label>
            <input
              type="password"
              required
              placeholder="Choose a password"
              value={form.password}
              onChange={set('password')}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none focus:border-brand-400 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
          <p className="text-sm font-bold text-brand-900">Registering a recipient organisation?</p>
          <p className="mt-1 text-xs text-slate-600">
            Share your organisation details and tell us what food you need.
          </p>
          <Link
            to="/register/organisation"
            className="mt-3 inline-flex rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-700"
          >
            Register as an organisation
          </Link>
        </div>

        <p className="text-center text-xs text-slate-500">
          Want to volunteer as a courier?{' '}
          <Link to="/volunteer-application" className="text-brand-600 font-semibold hover:underline">
            Submit a volunteer application
          </Link>
        </p>

        <p className="text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

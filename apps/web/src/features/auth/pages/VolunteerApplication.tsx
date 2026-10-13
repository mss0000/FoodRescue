import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { UserPlus } from 'lucide-react';

export default function VolunteerApplication() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    identificationInfo: '',
    hasVehicle: 'no',
    vehicleType: '',
    vehicleCapacity: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setForm((previous) => ({ ...previous, [field]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { hasVehicle, ...application } = form;
      const response = await apiClient.post('/auth/register-volunteer', {
        ...application,
        hasVehicle: hasVehicle === 'yes',
        vehicleType: hasVehicle === 'yes' ? form.vehicleType : undefined,
        vehicleCapacity: hasVehicle === 'yes' ? form.vehicleCapacity : undefined,
      });
      login(response.data.accessToken, response.data.user);
      navigate('/volunteer');
    } catch (err: any) {
      const message = err?.response?.data?.message;
      setError(Array.isArray(message) ? message[0] : message || 'Application could not be submitted. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto my-10">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto shadow-md mb-4">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-900">Volunteer Application</h1>
          <p className="text-sm text-slate-600 mt-2">
            The NGO reviews each application before volunteer tasks and availability are enabled.
          </p>
        </div>

        {error && <p role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-brand-900">
            Full name *
            <input required value={form.name} onChange={set('name')} autoComplete="name" className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Email address *
            <input required type="email" value={form.email} onChange={set('email')} autoComplete="email" className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Phone number *
            <input required type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Password (at least 8 characters) *
            <input required type="password" minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Identity information for NGO review *
            <textarea required value={form.identificationInfo} onChange={set('identificationInfo')} rows={3} className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
            <span className="block mt-1 font-normal text-slate-500">
              Explain how the NGO can verify your identity. Do not enter passwords or financial account details.
            </span>
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Do you have a vehicle for deliveries? *
            <select required value={form.hasVehicle} onChange={set('hasVehicle')} className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm bg-white">
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </label>
          {form.hasVehicle === 'yes' && (
            <>
              <label className="block text-xs font-semibold text-brand-900">
                Vehicle type *
                <select required value={form.vehicleType} onChange={set('vehicleType')} className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm bg-white">
                  <option value="">Select a vehicle</option>
                  <option value="CAR">Car</option>
                  <option value="VAN">Van</option>
                  <option value="MOTORCYCLE">Motorcycle</option>
                  <option value="BICYCLE">Bicycle</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-brand-900">
                Approximate carrying capacity *
                <input required value={form.vehicleCapacity} onChange={set('vehicleCapacity')} placeholder="e.g. 100 kg or 6 boxes" className="mt-1.5 w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm" />
              </label>
            </>
          )}

          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition disabled:opacity-60">
            {loading ? 'Submitting application…' : 'Create account and submit application'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500">
          Already have an account? <Link to="/login" className="text-brand-600 font-semibold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

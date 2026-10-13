import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, HandHeart, UserPlus } from 'lucide-react';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';

const initialForm = {
  name: '',
  email: '',
  password: '',
  orgType: '',
  contactPerson: '',
  phone: '',
  address: '',
  licenseInfo: '',
  capacity: '',
  acceptedFoodTypes: ['VEG'],
  acceptedFoodCategories: ['COOKED_MEALS'],
};

const foodTypes = [
  { value: 'VEG', label: 'Vegetarian' },
  { value: 'NON_VEG', label: 'Non-vegetarian' },
];
const foodCategories = [
  { value: 'COOKED_MEALS', label: 'Cooked meals' },
  { value: 'BAKERY', label: 'Bakery' },
  { value: 'PRODUCE', label: 'Fresh produce' },
  { value: 'PACKAGED_GOODS', label: 'Packaged goods' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'BEVERAGES', label: 'Beverages' },
];

const inputClassName =
  'mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500';
const labelClassName = 'block text-xs font-semibold text-brand-900';
type TextFormField = Exclude<keyof typeof initialForm, 'acceptedFoodTypes' | 'acceptedFoodCategories'>;

export default function RecipientRegistration() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (field: TextFormField) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setForm((previous) => ({ ...previous, [field]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.acceptedFoodTypes.length || !form.acceptedFoodCategories.length) {
      setError('Choose at least one food type and one food category your organisation accepts.');
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.post('/auth/register', {
        ...form,
        role: 'REGISTERED_ORGANISATION',
        capacity: Number(form.capacity),
        acceptedFoodTypes: form.acceptedFoodTypes,
        acceptedFoodCategories: form.acceptedFoodCategories,
        licenseInfo: form.licenseInfo || undefined,
      });
      login(response.data.accessToken, response.data.user);
      navigate('/organisation');
    } catch (registrationError: any) {
      const message = registrationError?.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message[0]
          : message || 'Registration could not be completed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto my-6 max-w-3xl">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <header className="bg-brand-900 px-6 py-8 text-white sm:px-10">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
            <HandHeart className="h-6 w-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">
            SharePlate recipient network
          </p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Register your organisation
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-200">
            Tell us about your organisation and choose the food types and categories
            you can safely accept. You can submit food requests after registering.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-8 p-6 sm:p-10">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <section className="space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <Building2 className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="font-bold text-brand-900">Organisation details</h2>
                <p className="mt-0.5 text-xs text-slate-500">Where food will be received and distributed</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClassName}>
                Organisation name *
                <input required value={form.name} onChange={set('name')} autoComplete="organization" className={inputClassName} placeholder="e.g. Sunshine Community Kitchen" />
              </label>
              <label className={labelClassName}>
                Organisation type *
                <select required value={form.orgType} onChange={set('orgType')} className={`${inputClassName} bg-white`}>
                  <option value="">Select a type</option>
                  <option value="ORPHANAGE">Orphanage / children’s home</option>
                  <option value="SHELTER">Shelter</option>
                  <option value="COMMUNITY_CENTRE">Community centre</option>
                  <option value="CHARITY">Charity</option>
                  <option value="SOUP_KITCHEN">Soup kitchen</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label className={labelClassName}>
                Contact person *
                <input required value={form.contactPerson} onChange={set('contactPerson')} autoComplete="name" className={inputClassName} placeholder="Full name" />
              </label>
              <label className={labelClassName}>
                Contact phone *
                <input required type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className={inputClassName} placeholder="Phone number" />
              </label>
              <label className={`${labelClassName} sm:col-span-2`}>
                Organisation address *
                <textarea required value={form.address} onChange={set('address')} rows={2} autoComplete="street-address" className={inputClassName} placeholder="Street, area, city" />
              </label>
              <label className={labelClassName}>
                People served / capacity *
                <input required type="number" min="1" step="1" value={form.capacity} onChange={set('capacity')} className={inputClassName} placeholder="e.g. 80" />
              </label>
              <label className={labelClassName}>
                Registration or license details
                <input value={form.licenseInfo} onChange={set('licenseInfo')} className={inputClassName} placeholder="Optional" />
              </label>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <HandHeart className="h-5 w-5 text-emerald-600" />
              <div>
                <h2 className="font-bold text-brand-900">Food your organisation accepts</h2>
                <p className="mt-0.5 text-xs text-slate-500">Only compatible donations will be recommended for allocation</p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <fieldset className="space-y-2">
                <legend className={labelClassName}>Dietary types accepted *</legend>
                {foodTypes.map((foodType) => (
                  <label key={foodType.value} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.acceptedFoodTypes.includes(foodType.value)}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        acceptedFoodTypes: event.target.checked
                          ? [...current.acceptedFoodTypes, foodType.value]
                          : current.acceptedFoodTypes.filter((value) => value !== foodType.value),
                      }))}
                      className="h-4 w-4 accent-brand-600"
                    />
                    {foodType.label}
                  </label>
                ))}
              </fieldset>
              <fieldset className="space-y-2">
                <legend className={labelClassName}>Food categories accepted *</legend>
                <div className="grid gap-2">
                  {foodCategories.map((category) => (
                    <label key={category.value} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.acceptedFoodCategories.includes(category.value)}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          acceptedFoodCategories: event.target.checked
                            ? [...current.acceptedFoodCategories, category.value]
                            : current.acceptedFoodCategories.filter((value) => value !== category.value),
                        }))}
                        className="h-4 w-4 accent-brand-600"
                      />
                      {category.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <UserPlus className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="font-bold text-brand-900">Account login</h2>
                <p className="mt-0.5 text-xs text-slate-500">Use these details to manage your organisation</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClassName}>
                Account email *
                <input required type="email" value={form.email} onChange={set('email')} autoComplete="email" className={inputClassName} placeholder="you@example.com" />
              </label>
              <label className={labelClassName}>
                Password (at least 8 characters) *
                <input required type="password" minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" className={inputClassName} placeholder="Create a password" />
              </label>
            </div>
          </section>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Submitting registration…' : 'Create account and submit food request'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

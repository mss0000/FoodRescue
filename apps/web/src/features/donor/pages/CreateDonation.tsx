import React, { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';
import { apiClient } from '../../../services/api-client';
import { 
  ArrowLeft, 
  Upload, 
  AlertTriangle, 
  CheckCircle, 
  MapPin, 
  Clock, 
  Utensils 
} from 'lucide-react';

const toLocalDateTimeInput = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

export default function CreateDonation() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    foodName: '',
    category: 'COOKED_MEALS',
    quantity: '',
    unit: 'MEALS',
    numberOfServings: '',
    foodType: 'VEG' as 'VEG' | 'NON_VEG',
    description: '',
    availableFrom: toLocalDateTimeInput(new Date()),
    expiryAt: toLocalDateTimeInput(new Date(Date.now() + 4 * 3600000)),
    pickupAddress: '',
    pickupInstructions: '',
    foodHandlingNotes: 'Store in temperature-controlled insulated container below 4°C or above 60°C.',
    isUrgent: false,
    images: [] as string[],
  });

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const expiryBeforePickup = Boolean(
    form.availableFrom &&
    form.expiryAt &&
    new Date(form.expiryAt).getTime() <= new Date(form.availableFrom).getTime(),
  );
  const pickupTimeInPast = Boolean(
    form.availableFrom &&
    new Date(form.availableFrom).getTime() < Date.now(),
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, res.data.url],
      }));
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not upload the photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (pickupTimeInPast) {
      setError('Pickup availability must be now or a future date and time.');
      return;
    }
    if (expiryBeforePickup) {
      setError('Expiry / Best Before must be later than the available pickup time.');
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      await donationService.create({
        foodName: form.foodName,
        category: form.category,
        description: form.description || undefined,
        quantity: Number(form.quantity),
        unit: form.unit,
        numberOfServings: form.numberOfServings ? Number(form.numberOfServings) : Number(form.quantity),
        foodType: form.foodType,
        availableFrom: new Date(form.availableFrom).toISOString(),
        expiryAt: new Date(form.expiryAt).toISOString(),
        pickupAddress: form.pickupAddress,
        notes: form.pickupInstructions || undefined,
        handlingInstructions: form.foodHandlingNotes || undefined,
        isUrgent: form.isUrgent,
        imageUrls: form.images,
      });
      navigate('/donor');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit donation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/donor"
        className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div>
          <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">Donation Form</span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">List Surplus Food Donation</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fill in accurate details to help the Central NGO rapidly verify and match with recipient shelters.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section: Basic Food Details */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
              1. Food Description
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Freshly Baked Focaccia & Pasta"
                  value={form.foodName}
                  onChange={(e) => setForm({ ...form, foodName: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                >
                  <option value="COOKED_MEALS">Cooked Hot Meals</option>
                  <option value="BAKERY">Bakery & Breads</option>
                  <option value="PRODUCE">Raw Fruits & Vegetables</option>
                  <option value="PACKAGED">Packaged Dry Goods</option>
                  <option value="DAIRY">Dairy & Beverages</option>
                  <option value="SANDWICHES">Sandwiches & Wraps</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.1"
                  placeholder="e.g. 50"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                >
                  <option value="MEALS">Meals</option>
                  <option value="KG">Kilograms (kg)</option>
                  <option value="PORTIONS">Portions</option>
                  <option value="TRAYS">Trays / Boxes</option>
                  <option value="LITRES">Litres</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Servings Count</label>
                <input
                  type="number"
                  placeholder="Estimated people fed"
                  value={form.numberOfServings}
                  onChange={(e) => setForm({ ...form, numberOfServings: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dietary Type</label>
              <div className="flex gap-4">
                <label className="inline-flex items-center text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="foodType"
                    checked={form.foodType === 'VEG'}
                    onChange={() => setForm({ ...form, foodType: 'VEG' })}
                    className="mr-2 text-brand-600 focus:ring-brand-500"
                  />
                  🥦 Vegetarian
                </label>
                <label className="inline-flex items-center text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="foodType"
                    checked={form.foodType === 'NON_VEG'}
                    onChange={() => setForm({ ...form, foodType: 'NON_VEG' })}
                    className="mr-2 text-brand-600 focus:ring-brand-500"
                  />
                  🍗 Non-Vegetarian
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description & Ingredients</label>
              <textarea
                rows={2}
                placeholder="List major items, allergens (nuts, gluten, dairy), and temperature details..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Section: Expiry & Urgency */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
              2. Timing & Urgency Windows
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Available For Pickup From *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.availableFrom}
                  onChange={(e) => setForm((previous) => ({ ...previous, availableFrom: e.target.value }))}
                  min={toLocalDateTimeInput(new Date())}
                  aria-invalid={pickupTimeInPast}
                  aria-describedby={pickupTimeInPast ? 'pickup-time-error' : undefined}
                  max={form.expiryAt || undefined}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry / Best Before *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.expiryAt}
                  onChange={(e) => setForm((previous) => ({ ...previous, expiryAt: e.target.value }))}
                  min={form.availableFrom || undefined}
                  aria-invalid={expiryBeforePickup}
                  aria-describedby={expiryBeforePickup ? 'expiry-pickup-error' : undefined}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>
            </div>

            {pickupTimeInPast && (
              <p id="pickup-time-error" role="alert" className="text-xs font-semibold text-rose-700">
                Pickup availability must be now or a future date and time.
              </p>
            )}
            {expiryBeforePickup && (
              <p id="expiry-pickup-error" role="alert" className="text-xs font-semibold text-rose-700">
                Expiry / Best Before must be later than the available pickup time.
              </p>
            )}

            <label className="flex items-center gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isUrgent}
                onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })}
                className="w-4 h-4 text-amber-600 rounded-sm focus:ring-amber-500"
              />
              <span className="text-xs text-amber-900 font-semibold">
                ⚠️ Mark as Urgent Rescue (Consumable within 3 hours — trigger priority dispatch)
              </span>
            </label>
          </div>

          {/* Section: Logistics & Safety */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
              3. Pickup Logistics & Food Safety
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Address *</label>
              <input
                type="text"
                required
                placeholder="Kitchen loading bay, door code, contact person..."
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Handling & Packaging Guidelines</label>
              <input
                type="text"
                value={form.foodHandlingNotes}
                onChange={(e) => setForm({ ...form, foodHandlingNotes: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Section: Food Photographs */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
              4. Food Photographs (Verification)
            </h2>
            <div className="flex flex-wrap items-center gap-4">
              <label className="cursor-pointer inline-flex items-center px-4 py-2 border border-dashed border-slate-300 hover:border-brand-500 rounded-xl text-xs font-semibold text-slate-600 hover:text-brand-600 bg-slate-50 transition">
                <Upload className="w-4 h-4 mr-1.5" />
                {uploading ? 'Uploading...' : 'Upload Food Photograph'}
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>

              {form.images.map((img, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200">
                  <img src={img} alt="Food preview" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || pickupTimeInPast || expiryBeforePickup}
            className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md transition disabled:opacity-50"
          >
            {submitting ? 'Submitting to Central NGO...' : 'Submit Food Donation'}
          </button>
        </form>
      </div>
    </div>
  );
}

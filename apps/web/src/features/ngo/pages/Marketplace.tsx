import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { demoInventory, demoPublicListings } from '../../../lib/demo-data';
import { useDemoData } from '../../../hooks/useDemoData';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { ArrowLeft, ShoppingBag, PlusCircle, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

export default function NgoMarketplace() {
  const { demoMode } = useAuth();
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [form, setForm] = useState({
    inventoryItemId: '',
    title: '',
    description: '',
    category: 'COOKED_MEALS',
    mode: 'FREE' as 'FREE' | 'LOW_COST',
    pricePerUnit: 0,
    quantity: '',
    availableUntil: new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 16),
    pickupAddress: 'Hope Central NGO Redistribution Hub, 100ft Road',
    pickupInstructions: 'Bring clean insulated container and show reservation claim code.',
    maxPerUser: 2,
  });
  const [submitting, setSubmitting] = useState(false);

  const { data } = useDemoData<{ listings: any[]; inventory: any[] }>(
    () => ({
      listings: demoPublicListings(),
      inventory: demoInventory().filter((i: any) => i.remainingQuantity > 0),
    }),
    async () => {
      const [listRes, invRes] = await Promise.all([
        apiClient.get('/public-listings'),
        apiClient.get('/inventory'),
      ]);
      return {
        listings: listRes.data || [],
        inventory: (invRes.data || []).filter((i: any) => i.remainingQuantity > 0),
      };
    },
  );
  const listings = data?.listings ?? [];
  const inventory = data?.inventory ?? [];

  // Preselect the first available batch so the publish form is usable straight away.
  React.useEffect(() => {
    if (inventory.length > 0 && !form.inventoryItemId) {
      setForm((prev) => ({
        ...prev,
        inventoryItemId: inventory[0].id,
        title: `Surplus ${inventory[0].donation?.foodName}`,
        quantity: String(inventory[0].remainingQuantity),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventory]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    if (!demoMode) {
      try {
        await apiClient.post('/public-listings', {
          ...form,
          quantity: Number(form.quantity),
          pricePerUnit: form.mode === 'LOW_COST' ? Number(form.pricePerUnit) : 0,
        });
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Failed to publish surplus');
        setSubmitting(false);
        return;
      }
    }
    setIsPublishModalOpen(false);
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Public Surplus Management</h1>
          <p className="text-xs text-slate-500">
            Release remaining unallocated surplus to citizens and communities as Free food or Low-Cost emergency surplus.
          </p>
        </div>

        <button
          onClick={() => setIsPublishModalOpen(true)}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4 mr-2" /> Publish Surplus Food
        </button>
      </div>

      {/* Active Listings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Active Public Listings ({listings.length})
          </span>
          <span className="text-xs text-slate-400">
            Automatically exhausts when claimed quantity hits 0 or deadline passes.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Listing Title</th>
                <th className="py-3 px-6">Pricing Mode</th>
                <th className="py-3 px-6">Available / Total Qty</th>
                <th className="py-3 px-6">Pickup Deadline</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                    No active public listings. Release unallocated inventory to start community claims!
                  </td>
                </tr>
              ) : (
                listings.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      {l.title}
                      <span className="block text-xs font-normal text-slate-400 mt-0.5">
                        Pickup: {l.pickupAddress}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      {l.mode === 'FREE' ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs">
                          FREE
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-xs">
                          ₹{l.pricePerUnit} / {l.unit}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      <strong className="text-emerald-700">{l.quantityAvailable}</strong> / {l.totalQuantity} {l.unit}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">
                      {new Date(l.availableUntil).toLocaleString()}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Publish Surplus Modal */}
      <Modal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        title="Publish Surplus to Public Marketplace"
        maxWidth="lg"
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Rescued Food from Inventory *
            </label>
            <select
              value={form.inventoryItemId}
              onChange={(e) => {
                const item = inventory.find((i) => i.id === e.target.value);
                setForm({
                  ...form,
                  inventoryItemId: e.target.value,
                  title: item ? `Surplus ${item.donation?.foodName}` : form.title,
                  quantity: item ? String(item.remainingQuantity) : form.quantity,
                });
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              required
            >
              <option value="">-- Choose Stock Item --</option>
              {inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.donation?.foodName} ({i.remainingQuantity} {i.unit} available)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Listing Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pricing Mode *</label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              >
                <option value="FREE">FREE for Public</option>
                <option value="LOW_COST">LOW_COST (Subsidized)</option>
              </select>
            </div>

            {form.mode === 'LOW_COST' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price per Portion (₹) *</label>
                <input
                  type="number"
                  min="1"
                  value={form.pricePerUnit}
                  onChange={(e) => setForm({ ...form, pricePerUnit: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                  required
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity to Publish *</label>
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Portions Per Citizen</label>
              <input
                type="number"
                min="1"
                value={form.maxPerUser}
                onChange={(e) => setForm({ ...form, maxPerUser: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Deadline *</label>
            <input
              type="datetime-local"
              required
              value={form.availableUntil}
              onChange={(e) => setForm({ ...form, availableUntil: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPublishModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Release Surplus Live'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

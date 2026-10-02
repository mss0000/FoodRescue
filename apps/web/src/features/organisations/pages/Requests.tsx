import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';

export default function OrgRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({
    foodType: 'VEG',
    quantity: '50',
    unit: 'MEALS',
    priority: 'HIGH',
    specialNotes: 'Require nutritious hot meals for children evening dinner.',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchProfileAndRequests();
  }, []);

  const fetchProfileAndRequests = async () => {
    try {
      const res = await apiClient.get('/organisations/profile');
      setProfile(res.data);
      if (res.data?.id) {
        const reqRes = await apiClient.get(`/organisations/${res.data.id}/requirements`);
        setRequests(reqRes.data || []);
      }
    } catch {
      // Mock fallback
      setRequests([
        {
          id: 'seed-req-1',
          foodType: 'VEG',
          quantity: 45,
          unit: 'MEALS',
          priority: 'URGENT',
          status: 'FULFILLED',
          specialNotes: 'Require vegetarian meals for 45 primary school kids.',
          createdAt: new Date().toISOString(),
        }
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;
    setSubmitting(true);
    try {
      await apiClient.post(`/organisations/${profile.id}/requirements`, {
        ...form,
        quantity: Number(form.quantity),
      });
      setSuccess(true);
      fetchProfileAndRequests();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to submit food request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/organisation" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition">
        <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Organisation Hub
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Raise Food Requirement</h2>
            <p className="text-xs text-slate-500">
              Submit your meal requirements to be factored into the Smart Allocation Engine.
            </p>
          </div>

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Food request submitted to Central NGO!
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dietary Type *</label>
              <select
                value={form.foodType}
                onChange={(e) => setForm({ ...form, foodType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              >
                <option value="VEG">Vegetarian Only</option>
                <option value="NON_VEG">Non-Vegetarian / Mixed</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                >
                  <option value="MEALS">Meals</option>
                  <option value="KG">Kilograms</option>
                  <option value="TRAYS">Trays</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Level *</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              >
                <option value="NORMAL">Normal Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="URGENT">Urgent (Immediate relief needed)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Special Requirements & Notes</label>
              <textarea
                rows={3}
                value={form.specialNotes}
                onChange={(e) => setForm({ ...form, specialNotes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
            >
              {submitting ? 'Submitting...' : 'Submit Food Request'}
            </button>
          </form>
        </div>

        {/* Right 2 Columns: Requests History */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Active & Past Requirements ({requests.length})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Quantity & Diet</th>
                  <th className="py-3 px-6">Priority</th>
                  <th className="py-3 px-6">Notes</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      {r.quantity} {r.unit}
                      <span className="block text-xs font-normal text-slate-400">{r.foodType}</span>
                    </td>
                    <td className="py-3.5 px-6">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        r.priority === 'URGENT' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {r.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600 max-w-xs">{r.specialNotes || '—'}</td>
                    <td className="py-3.5 px-6"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

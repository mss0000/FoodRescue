import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, ArrowRight, PlusCircle, Search } from 'lucide-react';

export default function Donations() {
  const [donations, setDonations] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    donationService
      .listMine()
      .then((data) => setDonations(data || []))
      .catch(() => setDonations([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = donations.filter((d) =>
    d.foodName?.toLowerCase().includes(filter.toLowerCase()) ||
    d.category?.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/donor" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">All Donation Listings</h1>
          <p className="text-xs text-slate-500">Review your past and active surplus food rescue records.</p>
        </div>
        <Link
          to="/donor/donations/new"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4 mr-2" /> New Donation
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by food name or category..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="flex-1 text-sm border-none focus:outline-hidden text-slate-700"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Food Name</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Quantity</th>
                <th className="py-3 px-6">Expiry</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    No donations found matching criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">{d.foodName}</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{d.category}</td>
                    <td className="py-3.5 px-6 font-medium text-slate-700">{d.quantity} {d.unit}</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{d.expiryAt ? new Date(d.expiryAt).toLocaleDateString() : 'N/A'}</td>
                    <td className="py-3.5 px-6"><StatusBadge status={d.status} /></td>
                    <td className="py-3.5 px-6 text-right">
                      <Link to={`/donor/donations/${d.id}`} className="text-xs font-semibold text-brand-600 hover:text-brand-800">
                        View Flow →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

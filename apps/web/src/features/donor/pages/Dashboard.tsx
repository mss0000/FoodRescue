import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { donationService } from '../../../services/donation.service';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { 
  PlusCircle, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Package, 
  Calendar,
  Utensils
} from 'lucide-react';

export default function DonorDashboard() {
  const { demoMode } = useAuth();
  const [donations, setDonations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    donationService
      .listMine()
      .then((data) => {
        setDonations(data || []);
      })
      .catch((error) => {
        if (demoMode) {
          setDonations([
            {
              id: 'seed-donation-1',
              foodName: 'Cooked Vegetable Biryani & Dal',
              category: 'COOKED_MEALS',
              quantity: 45,
              unit: 'MEALS',
              servings: 45,
              status: 'AVAILABLE',
              pickupAddress: 'Grand Palace Hotel, Banquet Kitchen, MG Road',
              expiryAt: new Date(Date.now() + 18000000).toISOString(),
              isUrgent: false,
            },
            {
              id: 'seed-donation-2',
              foodName: 'Assorted Gourmet Sandwiches & Wraps',
              category: 'SANDWICHES',
              quantity: 80,
              unit: 'MEALS',
              servings: 80,
              status: 'PARTIALLY_ALLOCATED',
              pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
              expiryAt: new Date(Date.now() + 7200000).toISOString(),
              isUrgent: true,
            }
          ]);
          return;
        }

        setDonations([]);
        setLoadError('Could not load your donations. Check your connection and try again.');
        console.error('Failed to load donor dashboard donations', error);
      })
      .finally(() => setLoading(false));
  }, [demoMode]);

  const totalDonatedMeals = donations.reduce((sum, d) => sum + (Number(d.quantity) || 0), 0);
  const activeDonations = donations.filter(d => !['COMPLETED', 'REJECTED'].includes(d.status)).length;
  const rescuedMeals = donations
    .filter(d => ['ACCEPTED', 'AVAILABLE', 'PARTIALLY_ALLOCATED', 'FULLY_ALLOCATED', 'PICKED_UP', 'DELIVERED', 'DISTRIBUTED', 'COMPLETED'].includes(d.status))
    .reduce((sum, d) => sum + (Number(d.quantity) || 0), 0);

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">Food Donor Portal</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Donor Dashboard</h1>
          <p className="text-sm text-slate-500">
            Create surplus listings, track NGO verification, and see meals reach people in need.
          </p>
        </div>
        <Link
          to="/donor/donations/new"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4 mr-2" />
          Create New Donation
        </Link>
      </div>

      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Total Meals Donated"
          value={`${totalDonatedMeals} Servings`}
          subtitle="Cumulative surplus rescued from your kitchen"
          color="brand"
          icon={<Utensils className="w-5 h-5" />}
        />
        <StatCard
          title="Active Donations"
          value={activeDonations}
          subtitle="Currently in verification, transit, or allocation"
          color="amber"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          title="Rescued by Central NGO"
          value={`${rescuedMeals} Meals`}
          subtitle="Verified and added to emergency relief ledger"
          color="emerald"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      {/* Active Donations Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your Donation Listings</h2>
            <p className="text-xs text-slate-400 mt-0.5">Real-time status tracking from submission to distribution</p>
          </div>
          <Link to="/donor/donations" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center">
            View all history <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Food Name & Category</th>
                <th className="py-3 px-6">Quantity / Servings</th>
                <th className="py-3 px-6">Expiry Window</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Traceability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                    No donations found. Click "Create New Donation" to begin!
                  </td>
                </tr>
              ) : (
                donations.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{d.foodName}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="px-1.5 py-0.5 rounded-xs bg-slate-100 text-slate-600 font-medium text-[10px]">
                          {d.category}
                        </span>
                        {d.isUrgent && (
                          <span className="px-1.5 py-0.5 rounded-xs bg-rose-100 text-rose-700 font-bold text-[10px] animate-pulse">
                            URGENT
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-700">
                      {d.quantity} {d.unit}
                      {d.numberOfServings && (
                        <span className="block text-xs text-slate-400 font-normal">
                          {d.numberOfServings} servings
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">
                      {d.expiryAt ? new Date(d.expiryAt).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        to={`/donor/donations/${d.id}`}
                        className="inline-flex items-center text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition"
                      >
                        Track Flow <ArrowRight className="w-3.5 h-3.5 ml-1" />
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

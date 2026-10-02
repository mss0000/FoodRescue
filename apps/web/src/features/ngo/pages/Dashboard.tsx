import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { 
  Building2, 
  Package, 
  AlertTriangle, 
  Truck, 
  Users, 
  CheckCircle2, 
  ArrowRight,
  ClipboardList,
  Sparkles,
  ShoppingBag,
  ShieldCheck
} from 'lucide-react';

export default function NgoDashboard() {
  const { demoMode } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [expiringItems, setExpiringItems] = useState<any[]>([]);
  const [pendingDonations, setPendingDonations] = useState<any[]>([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchNgoData();
  }, [demoMode]);

  const fetchNgoData = async () => {
    setLoadError('');
    try {
      const [impactRes, inventoryRes, pendingRes] = await Promise.all([
        apiClient.get('/reports/impact'),
        apiClient.get('/inventory'),
        apiClient.get('/donations/queue/pending'),
      ]);
      setSummary(impactRes.data);
      // Filter inventory expiring in 24 hours
      const now = new Date().getTime();
      const urgent = (inventoryRes.data || []).filter((item: any) => {
        const exp = new Date(item.expiryAt).getTime();
        return exp - now < 86400000 && item.remainingQuantity > 0;
      });
      setExpiringItems(urgent);
      setPendingDonations(pendingRes.data || []);
    } catch (error) {
      if (demoMode) {
        setSummary({
          totalFoodDonated: 270,
          totalFoodAccepted: 235,
          totalFoodDistributed: 45,
          totalFoodRemaining: 80,
          beneficiariesServed: 45,
          totalOrganisations: 2,
          totalVolunteers: 2,
          completedDeliveries: 1,
        });
        setExpiringItems([
          {
            id: 'seed-inv-2',
            donation: { foodName: 'Gourmet Sandwiches & Wraps', pickupAddress: 'Tech Park Cafe' },
            remainingQuantity: 40,
            unit: 'MEALS',
            expiryAt: new Date(Date.now() + 7200000).toISOString(),
          }
        ]);
        setPendingDonations([
          {
            id: 'seed-donation-3',
            foodName: 'Surplus Pastries & Croissants',
            quantity: 35,
            unit: 'MEALS',
            pickupAddress: 'Artisan Bakery, Indiranagar',
            expiryAt: new Date(Date.now() + 14400000).toISOString(),
          }
        ]);
        return;
      }

      setSummary(null);
      setExpiringItems([]);
      setPendingDonations([]);
      setLoadError('Could not load dashboard statistics. Check your connection and try again.');
      console.error('Failed to load NGO dashboard data', error);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header & Sub-navigation Hub */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-emerald-600 tracking-wider">Central NGO Hub</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Operational Control Center</h1>
          <p className="text-sm text-slate-500">
            Hope Central Food Bank — Complete management of donations, inventory, allocation, & dispatch.
          </p>
        </div>

        {/* Quick Hub Navigation Buttons */}
        <div className="flex flex-wrap gap-2">
          <Link to="/ngo/donations" className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition">
            Review Queue ({pendingDonations.length})
          </Link>
          <Link to="/ngo/inventory" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
            Inventory Ledger
          </Link>
          <Link to="/ngo/allocations" className="px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-semibold border border-brand-200 transition flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Smart Allocation
          </Link>
          <Link to="/ngo/logistics" className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200 transition">
            Logistics Dispatch
          </Link>
          <Link to="/ngo/organisations" className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold border border-blue-200 transition">
            Recipient Orgs
          </Link>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {/* Urgent Alert Banner (Expiring Food) */}
      {expiringItems.length > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Action Required: {expiringItems.length} Food Item(s) Expiring Soon!
              </h4>
              <p className="text-xs text-amber-700 mt-0.5">
                {expiringItems[0]?.donation?.foodName} ({expiringItems[0]?.remainingQuantity} {expiringItems[0]?.unit}) expires in under 24 hours. Allocate or publish to public surplus immediately.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/ngo/allocations"
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-xs transition"
            >
              Smart Allocate Now
            </Link>
            <Link
              to="/ngo/marketplace"
              className="px-3.5 py-1.5 bg-white border border-amber-300 text-amber-800 rounded-lg text-xs font-semibold hover:bg-amber-100 transition"
            >
              Publish to Public
            </Link>
          </div>
        </div>
      )}

      {/* Key Operational KPI Metrics */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Food Rescued"
            value={`${summary.totalFoodAccepted || 0} kg/meals`}
            subtitle="Logged into inventory ledger"
            color="emerald"
            icon={<Package className="w-5 h-5" />}
          />
          <StatCard
            title="Beneficiaries Reached"
            value={`${summary.beneficiariesServed || 0} People`}
            subtitle="Fed across verified partner shelters"
            color="purple"
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            title="Inventory Remaining"
            value={`${summary.totalFoodRemaining || 0} portions`}
            subtitle="Available for allocation"
            color="blue"
            icon={<Building2 className="w-5 h-5" />}
          />
          <StatCard
            title="Deliveries Completed"
            value={summary.completedDeliveries || 0}
            subtitle={`${summary.totalVolunteers || 0} active volunteer couriers`}
            color="brand"
            icon={<Truck className="w-5 h-5" />}
          />
        </div>
      )}

      {/* Two Column Section: Pending Queue + Active Deliveries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Verification Queue preview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Pending Donation Queue</h3>
              <p className="text-xs text-slate-400">Incoming food awaiting inspection & ledger entry</p>
            </div>
            <Link to="/ngo/donations" className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 flex items-center">
              View Queue <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="space-y-3">
            {pendingDonations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No donations currently pending review.</p>
            ) : (
              pendingDonations.slice(0, 3).map((d) => (
                <div key={d.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{d.foodName}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {d.quantity} {d.unit} • Pickup: {d.pickupAddress}
                    </p>
                  </div>
                  <Link
                    to="/ngo/donations"
                    className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition"
                  >
                    Review
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Operational Modules Quick Access Grid */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-base">Operational Modules</h3>
            <p className="text-xs text-slate-400">Access core sub-systems for food rescue workflows</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link to="/ngo/allocations" className="p-4 rounded-xl bg-purple-50/60 border border-purple-100 hover:border-purple-300 hover:shadow-xs transition group">
              <Sparkles className="w-5 h-5 text-purple-600 mb-2 group-hover:scale-110 transition transform" />
              <h4 className="text-xs font-bold text-purple-900">Smart Allocations</h4>
              <p className="text-[11px] text-purple-700 mt-0.5">Match food to recipient shelters</p>
            </Link>

            <Link to="/ngo/inventory" className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 hover:border-emerald-300 hover:shadow-xs transition group">
              <Package className="w-5 h-5 text-emerald-600 mb-2 group-hover:scale-110 transition transform" />
              <h4 className="text-xs font-bold text-emerald-900">Inventory Ledger</h4>
              <p className="text-[11px] text-emerald-700 mt-0.5">Real-time stock balance & expiry</p>
            </Link>

            <Link to="/ngo/logistics" className="p-4 rounded-xl bg-amber-50/60 border border-amber-100 hover:border-amber-300 hover:shadow-xs transition group">
              <Truck className="w-5 h-5 text-amber-600 mb-2 group-hover:scale-110 transition transform" />
              <h4 className="text-xs font-bold text-amber-900">Logistics Dispatch</h4>
              <p className="text-[11px] text-amber-700 mt-0.5">Assign drivers & track PODs</p>
            </Link>

            <Link to="/ngo/marketplace" className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 hover:border-blue-300 hover:shadow-xs transition group">
              <ShoppingBag className="w-5 h-5 text-blue-600 mb-2 group-hover:scale-110 transition transform" />
              <h4 className="text-xs font-bold text-blue-900">Public Marketplace</h4>
              <p className="text-[11px] text-blue-700 mt-0.5">Publish surplus for citizens</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

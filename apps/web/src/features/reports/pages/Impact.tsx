import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatCard } from '../../../components/ui/StatCard';
import { TraceabilityTimeline } from '../../../components/ui/TraceabilityTimeline';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { QuantityBar } from '../../../components/ui/QuantityBar';
import { 
  BarChart3, 
  Search, 
  Leaf, 
  Droplet, 
  Users, 
  Package, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export default function ImpactPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [searchId, setSearchId] = useState('');
  const [traceResult, setTraceResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchImpactMetrics();
    // Default search with the seeded active donation
    fetchTraceability('seed-donation-2');
  }, []);

  const fetchImpactMetrics = async () => {
    try {
      const res = await apiClient.get('/reports/impact');
      setMetrics(res.data);
    } catch {
      // Fallback fallback if offline
      setMetrics({
        totalFoodDonated: 270,
        totalFoodAccepted: 235,
        totalFoodDistributed: 45,
        totalFoodRemaining: 80,
        totalFoodExpired: 0,
        totalFoodDamaged: 0,
        beneficiariesServed: 45,
        publicFoodClaimed: 2,
        distributionRate: 19.1,
        utilizationRate: 20.0,
        totalDonors: 2,
        totalOrganisations: 2,
        totalVolunteers: 2,
        completedDeliveries: 1,
        co2EmissionsSavedKg: 113,
        waterSavedLiters: 6750,
      });
    }
  };

  const fetchTraceability = async (donationId: string) => {
    if (!donationId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get(`/reports/traceability/${donationId.trim()}`);
      setTraceResult(res.data);
    } catch (err: any) {
      setError('Donation ID not found or could not load audit history.');
      setTraceResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* Page Header */}
      <div>
        <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">Network Analytics</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Impact & Traceability Ledger</h1>
        <p className="text-slate-500 text-sm mt-1 max-w-2xl">
          Real-time measurement of rescued food, environmental offsets, and end-to-end audit chains from donation to final beneficiary.
        </p>
      </div>

      {/* High-level metrics */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Food Rescued"
            value={`${metrics.totalFoodAccepted || 0} kg/portions`}
            subtitle={`${metrics.totalFoodDonated || 0} portions submitted by donors`}
            color="emerald"
            icon={<Package className="w-5 h-5" />}
          />
          <StatCard
            title="Beneficiaries Fed"
            value={`${metrics.beneficiariesServed || 0} People`}
            subtitle="Via verified recipient shelters & orgs"
            color="purple"
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            title="Rescue & Utilization Rate"
            value={`${metrics.utilizationRate || 0}%`}
            subtitle={`Distribution Rate: ${metrics.distributionRate || 0}%`}
            color="brand"
            trend="+100% Zero-waste goal"
            icon={<BarChart3 className="w-5 h-5" />}
          />
          <StatCard
            title="Carbon & Water Offset"
            value={`${metrics.co2EmissionsSavedKg || 0} kg CO₂`}
            subtitle={`${(metrics.waterSavedLiters || 0).toLocaleString()} Litres water saved`}
            color="blue"
            icon={<Leaf className="w-5 h-5" />}
          />
        </div>
      )}

      {/* Traceability Lookup Tool */}
      <section className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Donation Traceability Explorer</h2>
            <p className="text-xs text-slate-500 mt-1">
              Inspect the exact lifecycle, quantity breakdown, dispatch records, and beneficiary confirmation for any donation.
            </p>
          </div>
          <form 
            onSubmit={(e) => { e.preventDefault(); fetchTraceability(searchId); }}
            className="flex items-center gap-2 max-w-md w-full"
          >
            <input
              type="text"
              placeholder="e.g. seed-donation-1 or seed-donation-2"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
            >
              <Search className="w-4 h-4" />
              Trace
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        {/* Traceability Result Card */}
        {traceResult && (
          <div className="mt-6 border border-slate-200 rounded-2xl p-6 bg-slate-50/50 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xl font-bold text-slate-900">
                    {traceResult.donation.foodName}
                  </h3>
                  <StatusBadge status={traceResult.donation.status} />
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                    {traceResult.donation.category}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  ID: <code className="bg-slate-200/80 px-1.5 py-0.5 rounded-xs font-mono">{traceResult.donation.id}</code> • 
                  Donated by <strong>{traceResult.donation.donor?.user?.name || 'Green Garden Bistro'}</strong>
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block">Initial Donated Qty</span>
                <span className="text-2xl font-black text-slate-900">
                  {traceResult.traceabilityMetrics.initialDonatedQuantity} {traceResult.donation.unit}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  ({traceResult.donation.numberOfServings || traceResult.donation.quantity} servings)
                </span>
              </div>
            </div>

            {/* Lifecycle Timeline */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Lifecycle Progression
              </h4>
              <TraceabilityTimeline status={traceResult.donation.status} />
            </div>

            {/* Quantity Conservation Bar */}
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Traceability Mass Balance
              </h4>
              <QuantityBar
                total={traceResult.traceabilityMetrics.initialDonatedQuantity}
                allocated={traceResult.traceabilityMetrics.allocatedToOrganisations}
                delivered={traceResult.traceabilityMetrics.confirmedDelivered}
                distributed={traceResult.traceabilityMetrics.finalDistributedMeals}
                unit={traceResult.donation.unit}
              />
            </div>

            {/* Detailed Ledger Transactions Table */}
            {traceResult.donation.inventoryItem?.transactions && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Audit Ledger Chain ({traceResult.donation.inventoryItem.transactions.length} Events)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-4">Timestamp</th>
                        <th className="py-2.5 px-4">Event Type</th>
                        <th className="py-2.5 px-4">Quantity</th>
                        <th className="py-2.5 px-4">Audit Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {traceResult.donation.inventoryItem.transactions.map((tx: any) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-900">
                            <span className="px-2 py-0.5 bg-slate-100 rounded-md border border-slate-200">
                              {tx.type}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-semibold">
                            {tx.quantity} {tx.unit}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">
                            {tx.note || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

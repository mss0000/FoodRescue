import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { 
  Building2, 
  Users, 
  Truck, 
  Package, 
  PlusCircle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  ClipboardList
} from 'lucide-react';

export default function OrgDashboard() {
  const { demoMode } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [beneficiaries, setBeneficiaries] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [incomingDeliveries, setIncomingDeliveries] = useState<any[]>([]);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isDistributeModalOpen, setIsDistributeModalOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
  const [receiptForm, setReceiptForm] = useState({ quantityReceived: '', receiptNotes: '' });
  const [distributeForm, setDistributeForm] = useState({
    beneficiaryGroupId: '',
    quantityDistributed: '',
    quantityDamaged: '0',
    numberOfBeneficiaries: '',
    distributionNotes: '',
  });
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchOrgData();
  }, [demoMode]);

  const fetchOrgData = async () => {
    setLoadError('');
    try {
      const res = await apiClient.get('/organisations/profile');
      const data = res.data;
      setProfile(data);
      setBeneficiaries(data.beneficiaryGroups || []);
      setAllocations(data.allocations || []);
      const deliveries = (data.allocations || [])
        .map((a: any) => a.delivery)
        .filter(Boolean);
      setIncomingDeliveries(deliveries);
    } catch (error) {
      if (demoMode) {
        setProfile({
          name: "Sunshine Children's Home",
          capacity: 65,
          address: '42 Orchard Road, Bangalore',
          verificationStatus: 'APPROVED',
        });
        setBeneficiaries([
          { id: 'seed-bg-1', name: 'Primary Dormitory Children', numberOfPeople: 45, dietaryRequirements: 'VEGETARIAN' },
          { id: 'seed-bg-2', name: 'Elder Care Ward', numberOfPeople: 20, dietaryRequirements: 'SOFT_DIET' },
        ]);
        setAllocations([
          {
            id: 'seed-alloc-1',
            quantity: 45,
            unit: 'MEALS',
            status: 'ALLOCATED',
            inventoryItem: { donation: { foodName: 'Cooked Vegetable Biryani & Dal' } },
            delivery: {
              id: 'seed-del-mock',
              quantityDispatched: 45,
              status: 'IN_TRANSIT',
              pickupAddress: 'Grand Palace Hotel Kitchen',
            }
          }
        ]);
        return;
      }

      setProfile(null);
      setBeneficiaries([]);
      setAllocations([]);
      setIncomingDeliveries([]);
      setLoadError('Could not load your organisation dashboard. Check your connection and try again.');
      console.error('Failed to load organisation dashboard data', error);
    }
  };

  const handleConfirmReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDelivery) return;
    try {
      await apiClient.post(`/organisations/deliveries/${selectedDelivery.id}/confirm-receipt`, {
        quantityReceived: Number(receiptForm.quantityReceived),
        receiptNotes: receiptForm.receiptNotes,
      });
      setIsConfirmModalOpen(false);
      fetchOrgData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Receipt confirmation failed');
    }
  };

  const handleRecordDistribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;
    try {
      await apiClient.post(`/organisations/${profile.id}/distributions`, {
        deliveryId: selectedDelivery?.id,
        beneficiaryGroupId: distributeForm.beneficiaryGroupId || undefined,
        quantityReceived: Number(receiptForm.quantityReceived || selectedDelivery?.quantityDispatched || 0),
        quantityDistributed: Number(distributeForm.quantityDistributed),
        quantityDamaged: Number(distributeForm.quantityDamaged || 0),
        numberOfBeneficiaries: Number(distributeForm.numberOfBeneficiaries),
        distributionNotes: distributeForm.distributionNotes,
      });
      setIsDistributeModalOpen(false);
      fetchOrgData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to record distribution');
    }
  };

  return (
    <div className="space-y-8">
      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-blue-600 tracking-wider">Recipient Organisation Hub</span>
            <StatusBadge status={profile?.verificationStatus || 'APPROVED'} size="sm" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {profile?.name || "Sunshine Children's Home"}
          </h1>
          <p className="text-sm text-slate-500">
            {profile?.address || 'Bangalore'} • Managing food requests, deliveries, and beneficiary meal distribution.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/organisation/requests"
            className="inline-flex items-center px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" /> Raise Food Request
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Beneficiary Capacity"
          value={`${profile?.capacity || 65} People`}
          subtitle="Dependents registered under your care"
          color="purple"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="Allocations Received"
          value={allocations.length}
          subtitle="Rescued food batches matched by NGO"
          color="blue"
          icon={<Package className="w-5 h-5" />}
        />
        <StatCard
          title="Incoming Deliveries"
          value={incomingDeliveries.filter((d) => d.status !== 'RECEIPT_CONFIRMED').length}
          subtitle="In transit from donor kitchens"
          color="amber"
          icon={<Truck className="w-5 h-5" />}
        />
      </div>

      {/* Beneficiary Groups Preview */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Beneficiary Groups</h3>
            <p className="text-xs text-slate-400">Headcounts and special dietary requirements for accurate food matching</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {beneficiaries.map((bg) => (
            <div key={bg.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="font-bold text-sm text-slate-900">{bg.name}</div>
              <div className="text-xs text-slate-500 mt-1">
                Headcount: <strong className="text-purple-700">{bg.numberOfPeople} People</strong>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Diet: <span className="font-medium text-slate-600">{bg.dietaryRequirements || 'Standard'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Allocations & Delivery Confirmation Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Incoming & Completed Deliveries ({allocations.length})
          </span>
          <span className="text-xs text-slate-400">
            Confirm quantity received to maintain the complete food traceability chain.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Allocated Food</th>
                <th className="py-3 px-6">Dispatched Qty</th>
                <th className="py-3 px-6">Delivery Status</th>
                <th className="py-3 px-6 text-right">Receipt & Distribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allocations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400 text-xs">
                    No active allocations yet. Submit a food request to notify the Central NGO!
                  </td>
                </tr>
              ) : (
                allocations.map((a) => {
                  const del = a.delivery;
                  const isDelivered = del?.status === 'DELIVERED';
                  const isConfirmed = del?.status === 'RECEIPT_CONFIRMED' || a.status === 'CONFIRMED';

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        {a.inventoryItem?.donation?.foodName || 'Rescued Food'}
                        <span className="block text-xs font-normal text-slate-400">
                          {a.quantity} {a.unit}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-800">
                        {del?.quantityDispatched || a.quantity} {a.unit}
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={del?.status || a.status} />
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                        {isDelivered && !isConfirmed && (
                          <button
                            onClick={() => {
                              setSelectedDelivery(del);
                              setReceiptForm({ quantityReceived: String(del.quantityDispatched), receiptNotes: '' });
                              setIsConfirmModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
                          >
                            Confirm Receipt
                          </button>
                        )}
                        {isConfirmed && (
                          <button
                            onClick={() => {
                              setSelectedDelivery(del);
                              setDistributeForm({
                                beneficiaryGroupId: beneficiaries[0]?.id || '',
                                quantityDistributed: String(del?.quantityReceived || a.quantity),
                                quantityDamaged: '0',
                                numberOfBeneficiaries: String(profile?.capacity || 65),
                                distributionNotes: 'Served hot meals during evening dinner distribution.',
                              });
                              setIsDistributeModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition"
                          >
                            Log Beneficiary Distribution
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Receipt Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirm Delivery Receipt"
      >
        <form onSubmit={handleConfirmReceipt} className="space-y-4">
          <p className="text-xs text-slate-600">
            Verify actual portions received from the volunteer driver against the dispatched quantity (
            <strong>{selectedDelivery?.quantityDispatched} units</strong>).
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Quantity Received *
            </label>
            <input
              type="number"
              required
              max={selectedDelivery?.quantityDispatched}
              value={receiptForm.quantityReceived}
              onChange={(e) => setReceiptForm({ ...receiptForm, quantityReceived: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Condition & Receipt Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Received hot in sealed containers. All tamper seals intact."
              value={receiptForm.receiptNotes}
              onChange={(e) => setReceiptForm({ ...receiptForm, receiptNotes: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsConfirmModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs transition"
            >
              Confirm Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Beneficiary Distribution Modal */}
      <Modal
        isOpen={isDistributeModalOpen}
        onClose={() => setIsDistributeModalOpen(false)}
        title="Log Beneficiary Distribution"
      >
        <form onSubmit={handleRecordDistribution} className="space-y-4">
          <p className="text-xs text-slate-600">
            Record meals served to finalize the food traceability lifecycle and measure people benefited.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Beneficiary Group *
            </label>
            <select
              value={distributeForm.beneficiaryGroupId}
              onChange={(e) => setDistributeForm({ ...distributeForm, beneficiaryGroupId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            >
              {beneficiaries.map((bg) => (
                <option key={bg.id} value={bg.id}>
                  {bg.name} ({bg.numberOfPeople} people)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meals Distributed *</label>
              <input
                type="number"
                required
                value={distributeForm.quantityDistributed}
                onChange={(e) => setDistributeForm({ ...distributeForm, quantityDistributed: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Number of People Fed *</label>
              <input
                type="number"
                required
                value={distributeForm.numberOfBeneficiaries}
                onChange={(e) => setDistributeForm({ ...distributeForm, numberOfBeneficiaries: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Distribution Notes</label>
            <input
              type="text"
              value={distributeForm.distributionNotes}
              onChange={(e) => setDistributeForm({ ...distributeForm, distributionNotes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsDistributeModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 shadow-xs transition"
            >
              Complete Food Journey
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

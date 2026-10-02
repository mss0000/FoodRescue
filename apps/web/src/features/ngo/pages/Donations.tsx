import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { ArrowLeft, CheckCircle2, XCircle, Clock, MapPin, Eye } from 'lucide-react';

export default function NgoDonations() {
  const [pending, setPending] = useState<any[]>([]);
  const [selectedDonation, setSelectedDonation] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingQueue();
  }, []);

  const fetchPendingQueue = async () => {
    setLoading(true);
    try {
      const data = await donationService.pendingQueue();
      setPending(data || []);
    } catch {
      // Demo mock fallback
      setPending([
        {
          id: 'seed-donation-3',
          foodName: 'Bakery Croissants & Pastries',
          category: 'BAKERY',
          quantity: 35,
          unit: 'MEALS',
          numberOfServings: 35,
          pickupAddress: 'Indiranagar 100ft Road, Bangalore',
          expiryAt: new Date(Date.now() + 14400000).toISOString(),
          foodHandlingNotes: 'Store dry in clean covered bins. Keep away from moisture.',
          description: 'Butter croissants, chocolate danishes, and whole wheat baguettes.',
          status: 'PENDING_VERIFICATION',
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id: string, accept: boolean, reason?: string) => {
    try {
      await donationService.verify(id, accept, reason);
      setPending((prev) => prev.filter((d) => d.id !== id));
      setIsRejectModalOpen(false);
      setSelectedDonation(null);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Verification update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Donation Verification Queue</h1>
          <p className="text-xs text-slate-500">
            Inspect donor submissions, verify food safety details, and accept food into inventory ledger.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Pending Submissions ({pending.length})
          </span>
          <button onClick={fetchPendingQueue} className="text-xs text-emerald-600 font-semibold hover:underline">
            Refresh Queue
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Food Name & Description</th>
                <th className="py-3 px-6">Quantity</th>
                <th className="py-3 px-6">Expiry Window</th>
                <th className="py-3 px-6">Pickup Location</th>
                <th className="py-3 px-6 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pending.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                    🎉 All pending donations have been reviewed! Check Inventory Ledger for accepted stock.
                  </td>
                </tr>
              ) : (
                pending.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{d.foodName}</div>
                      <div className="text-xs text-slate-500 mt-0.5 max-w-sm line-clamp-1">
                        {d.description || d.foodHandlingNotes || 'No notes provided'}
                      </div>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      {d.quantity} {d.unit}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">
                      {d.expiryAt ? new Date(d.expiryAt).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600 max-w-xs truncate">
                      {d.pickupAddress}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleVerify(d.id, true)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => {
                            setSelectedDonation(d);
                            setIsRejectModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Food Donation"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Please provide a specific reason for rejecting <strong>{selectedDonation?.foodName}</strong>. The donor will be notified.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason *</label>
            <textarea
              rows={3}
              placeholder="e.g. Inadequate temperature control, packaging damaged, past safety window..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsRejectModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={() => handleVerify(selectedDonation?.id, false, rejectReason)}
              className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-xs transition"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

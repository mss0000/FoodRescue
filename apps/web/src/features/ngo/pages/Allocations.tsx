import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { 
  ArrowLeft, 
  Sparkles, 
  Building2, 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export default function NgoAllocations() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [allocationForm, setAllocationForm] = useState({
    organisationId: '',
    quantity: '',
    requestId: '',
    matchScore: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAvailableInventory();
  }, []);

  const fetchAvailableInventory = async () => {
    try {
      const res = await apiClient.get('/inventory');
      const avail = (res.data || []).filter((i: any) => i.remainingQuantity > 0);
      setInventory(avail);
      if (avail.length > 0) {
        handleSelectItem(avail[0]);
      }
    } catch {
      // Fallback
      const mockAvail = [
        {
          id: 'seed-inv-1',
          remainingQuantity: 45,
          unit: 'MEALS',
          expiryAt: new Date(Date.now() + 18000000).toISOString(),
          donation: { foodName: 'Cooked Vegetable Biryani & Dal', pickupAddress: 'Grand Palace Hotel' },
        },
        {
          id: 'seed-inv-2',
          remainingQuantity: 35,
          unit: 'MEALS',
          expiryAt: new Date(Date.now() + 7200000).toISOString(),
          donation: { foodName: 'Gourmet Sandwiches & Wraps', pickupAddress: 'Tech Park Cafe' },
        }
      ];
      setInventory(mockAvail);
      handleSelectItem(mockAvail[0]);
    }
  };

  const handleSelectItem = async (item: any) => {
    setSelectedItem(item);
    setLoadingSuggestions(true);
    setSuccessMsg(null);
    try {
      const res = await apiClient.get(`/allocations/suggest/${item.id}`);
      setSuggestions(res.data || []);
      if (res.data && res.data.length > 0) {
        const top = res.data[0];
        setAllocationForm({
          organisationId: top.organisationId,
          quantity: String(Math.min(item.remainingQuantity, top.recommendedQuantity || item.remainingQuantity)),
          requestId: top.requestId || '',
          matchScore: top.matchScore || 85,
        });
      }
    } catch {
      // Mock suggestions
      const mockSug = [
        {
          organisationId: 'seed-org-1',
          name: "Sunshine Children's Home",
          beneficiaries: 65,
          matchScore: 92,
          reasons: ['Capacity match (65 children)', 'Urgent active food request', 'Compatible food type (Vegetarian)'],
          recommendedQuantity: 45,
          requestId: 'seed-req-1',
        },
        {
          organisationId: 'seed-org-2',
          name: 'Hope Community Shelter',
          beneficiaries: 80,
          matchScore: 78,
          reasons: ['Shelter capacity (80 beds)', 'Nearby distribution location'],
          recommendedQuantity: 40,
        }
      ];
      setSuggestions(mockSug);
      setAllocationForm({
        organisationId: mockSug[0].organisationId,
        quantity: String(item.remainingQuantity),
        requestId: mockSug[0].requestId || '',
        matchScore: mockSug[0].matchScore,
      });
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !allocationForm.organisationId) return;
    setSubmitting(true);
    try {
      await apiClient.post('/allocations', {
        inventoryItemId: selectedItem.id,
        organisationId: allocationForm.organisationId,
        quantity: Number(allocationForm.quantity),
        requestId: allocationForm.requestId || undefined,
        matchScore: allocationForm.matchScore,
      });
      setSuccessMsg(`Successfully allocated ${allocationForm.quantity} ${selectedItem.unit} and created Delivery Task!`);
      fetchAvailableInventory();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Allocation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            Rule-Based Smart Allocation Engine
          </h1>
          <p className="text-xs text-slate-500">
            Intelligently rank registered organisations based on urgency, capacity, active requests, and nutritional compatibility.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Select Inventory Item */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            1. Select Rescued Food ({inventory.length})
          </h2>

          <div className="space-y-2.5">
            {inventory.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No unallocated food in inventory.</p>
            ) : (
              inventory.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  className={`w-full text-left p-3.5 rounded-xl border transition ${
                    selectedItem?.id === item.id
                      ? 'bg-purple-50/70 border-purple-300 ring-2 ring-purple-100'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-semibold text-xs text-slate-900">
                    {item.donation?.foodName || 'Surplus Food'}
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
                    <span>Avail: <strong className="text-purple-700">{item.remainingQuantity} {item.unit}</strong></span>
                    <span>Expires: {new Date(item.expiryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right 2 Columns: Ranked Organisation Recommendations & Allocation Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  2. AI/Rule-Scored Recipient Matches
                </h2>
                <p className="text-xs text-slate-400">Ranked by headcounts, nutritional requests, and emergency urgency</p>
              </div>
            </div>

            {loadingSuggestions ? (
              <p className="text-xs text-slate-400 py-8 text-center">Scoring registered organisations...</p>
            ) : suggestions.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No verified recipient organisations available for allocation.</p>
            ) : (
              <div className="space-y-3">
                {suggestions.map((sug, idx) => (
                  <div
                    key={sug.organisationId}
                    onClick={() => {
                      setAllocationForm({
                        organisationId: sug.organisationId,
                        quantity: String(Math.min(selectedItem?.remainingQuantity || 0, sug.recommendedQuantity || selectedItem?.remainingQuantity)),
                        requestId: sug.requestId || '',
                        matchScore: sug.matchScore,
                      });
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition ${
                      allocationForm.organisationId === sug.organisationId
                        ? 'bg-purple-50/60 border-purple-400 ring-2 ring-purple-100'
                        : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{sug.name}</h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                        {sug.matchScore}% Match
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(sug.reasons || []).map((r: string, i: number) => (
                        <span key={i} className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-600 font-medium">
                          ✓ {r}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Allocation Form Confirmation */}
            {selectedItem && (
              <form onSubmit={handleAllocate} className="pt-4 border-t border-slate-100 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Allocate Quantity ({selectedItem.unit}) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max={selectedItem.remainingQuantity}
                      value={allocationForm.quantity}
                      onChange={(e) => setAllocationForm({ ...form => ({ ...form, quantity: e.target.value }) })}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Max available: {selectedItem.remainingQuantity} {selectedItem.unit}
                    </span>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={submitting || !allocationForm.organisationId}
                      className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting ? 'Confirming Allocation...' : 'Confirm Allocation & Create Delivery'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

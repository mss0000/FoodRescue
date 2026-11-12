import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { useApiData } from '../../../hooks/useApiData';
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

const accepts = (stored: string | null | undefined, value: string, defaults: string[]) =>
  (stored == null ? defaults : stored.split(',').map((entry) => entry.trim().toUpperCase()))
    .includes(value.toUpperCase());

const requestMatchesItem = (request: any, item: any) =>
  (!request.inventoryItemId || request.inventoryItemId === item.id)
  && (!request.foodType || request.foodType === item.donation?.foodType)
  && (!request.category || request.category === item.donation?.category);

export default function NgoAllocations() {
  const [searchParams] = useSearchParams();
  const requestedItemId = searchParams.get('item');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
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

  const { data, reload } = useApiData<{ inventory: any[]; requests: any[] }>(
    async () => {
      const [inventoryResponse, requestsResponse] = await Promise.all([
        apiClient.get('/inventory?availableOnly=true'),
        apiClient.get('/allocations/requests/open'),
      ]);
      return {
        inventory: (inventoryResponse.data || []).filter((item: any) => item.remainingQuantity > 0),
        requests: requestsResponse.data || [],
      };
    },
  );
  const inventory = data?.inventory ?? [];
  const requests = data?.requests ?? [];
  const compatibleRequests = selectedItem
    ? requests.filter((request) =>
        accepts(request.organisation.acceptedFoodTypes, selectedItem.donation?.foodType, ['VEG', 'NON_VEG'])
        && accepts(
          request.organisation.acceptedFoodCategories,
          selectedItem.donation?.category,
          ['COOKED_MEALS', 'BAKERY', 'PRODUCE', 'PACKAGED_GOODS', 'DAIRY', 'BEVERAGES'],
        )
        && requestMatchesItem(request, selectedItem),
      )
    : requests;

  // Keep the panel in sync when data arrives from either source.
  React.useEffect(() => {
    if (!inventory.length) return;
    const requestedItem = requestedItemId
      ? inventory.find((item) => item.id === requestedItemId)
      : undefined;
    const itemToSelect = requestedItem || (!selectedItem ? inventory[0] : undefined);
    if (itemToSelect && selectedItem?.id !== itemToSelect.id) {
      handleSelectItem(itemToSelect);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventory, requestedItemId, selectedItem?.id]);

  const handleSelectItem = async (item: any, request?: any) => {
    setSelectedItem(item);
    setSelectedRequest(request || null);
    setLoadingSuggestions(true);
    setSuccessMsg(null);
    try {
      const suggestions = (await apiClient.get(`/allocations/suggest/${item.id}`)).data || [];
      setSuggestions(suggestions);
      if (request) {
        const match = suggestions.find((suggestion: any) => suggestion.organisation.id === request.organisationId);
        const requestedRemaining = request.remainingQuantity ?? request.quantity;
        setAllocationForm({
          organisationId: request.organisationId,
          quantity: String(Math.min(item.remainingQuantity, requestedRemaining)),
          requestId: request.id,
          matchScore: match?.score || 0,
        });
      } else if (suggestions.length > 0) {
        const top = suggestions[0];
        setAllocationForm({
          organisationId: top.organisation.id,
          quantity: String(Math.min(item.remainingQuantity, top.recommendedQuantity || item.remainingQuantity)),
          requestId: top.matchedRequest?.id || '',
          matchScore: top.score,
        });
      } else {
        setAllocationForm({ organisationId: '', quantity: '', requestId: '', matchScore: 0 });
      }
    } catch {
      alert('Could not load allocation suggestions. Please try again.');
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
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Allocation failed');
      setSubmitting(false);
      return;
    }
    setSuccessMsg(`Successfully allocated ${allocationForm.quantity} ${selectedItem.unit} and created Delivery Task!`);
    setSubmitting(false);
    setSelectedItem(null);
    setSelectedRequest(null);
    setSuggestions([]);
    setAllocationForm({ organisationId: '', quantity: '', requestId: '', matchScore: 0 });
    await reload();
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

      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 bg-slate-50 border-b border-slate-100">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">Recipient Food Requests</h2>
          <p className="text-xs text-slate-500 mt-1">Choose an open request to prepare an allocation to that recipient.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {compatibleRequests.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">
              {selectedItem
                ? 'There are no open requests from organisations that accept this food type and category.'
                : 'There are no open recipient requests.'}
            </p>
          ) : compatibleRequests.map((request) => {
            const requestedItem = request.inventoryItem
              ? inventory.find((item) => item.id === request.inventoryItem.id)
              : selectedItem && requestMatchesItem(request, selectedItem)
                ? selectedItem
                : inventory.find((item) => requestMatchesItem(request, item));
            return (
              <div key={request.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-sm text-slate-900">{request.organisation.name}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Wants {request.remainingQuantity} {request.unit}
                    {request.inventoryItem?.donation?.foodName
                      ? ` of ${request.inventoryItem.donation.foodName}`
                      : ` of ${request.foodType || 'matching'} food`}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    <StatusBadge status={request.priority} size="sm" />{' '}
                    <span className="ml-1">Request status: {request.status}</span>
                    {request.specialNotes ? ` · ${request.specialNotes}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!requestedItem || !request.remainingQuantity}
                  onClick={() => requestedItem && handleSelectItem(requestedItem, request)}
                  className="shrink-0 rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {requestedItem ? 'Prepare allocation' : 'No matching food available'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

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
                    key={sug.organisation.id}
                    onClick={() => {
                      if (selectedRequest) return;
                      setAllocationForm({
                        organisationId: sug.organisation.id,
                        quantity: String(Math.min(selectedItem?.remainingQuantity || 0, sug.recommendedQuantity || selectedItem?.remainingQuantity)),
                        requestId: sug.matchedRequest?.id || '',
                        matchScore: sug.score,
                      });
                    }}
                    className={`p-4 rounded-xl border ${selectedRequest ? 'cursor-default' : 'cursor-pointer'} transition ${
                      allocationForm.organisationId === sug.organisation.id
                        ? 'bg-purple-50/60 border-purple-400 ring-2 ring-purple-100'
                        : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{sug.organisation.name}</h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                        {sug.score}% Match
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
                      max={Math.min(selectedItem.remainingQuantity, selectedRequest?.remainingQuantity ?? selectedItem.remainingQuantity)}
                      value={allocationForm.quantity}
                      onChange={(e) => setAllocationForm((form) => ({ ...form, quantity: e.target.value }))}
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

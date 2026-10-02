import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { 
  ShoppingBag, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  Search, 
  Filter, 
  Tag, 
  Heart,
  QrCode
} from 'lucide-react';

export default function Browse() {
  const [listings, setListings] = useState<any[]>([]);
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [claimQty, setClaimQty] = useState(1);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [confirmedClaim, setConfirmedClaim] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [myClaims, setMyClaims] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'BROWSE' | 'MY_CLAIMS'>('BROWSE');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings();
    fetchMyClaims();
  }, []);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/public-listings');
      setListings(res.data || []);
    } catch {
      // Mock fallback
      setListings([
        {
          id: 'seed-listing-1',
          title: 'Prepared Vegetarian Meals (Rice & Curry)',
          category: 'COOKED_MEALS',
          mode: 'FREE',
          pricePerUnit: 0,
          quantityAvailable: 15,
          totalQuantity: 20,
          unit: 'MEALS',
          status: 'ACTIVE',
          availableUntil: new Date(Date.now() + 7200000).toISOString(),
          pickupAddress: 'Hope Central NGO Redistribution Hub, 100ft Road',
          pickupInstructions: 'Bring clean insulated container. Show your reservation claim code.',
          description: 'Nutritious hot vegetarian meals prepared under hygienic certified kitchen protocols.',
        },
        {
          id: 'seed-listing-2',
          title: 'Artisan Whole Wheat Bread & Baguettes',
          category: 'BAKERY',
          mode: 'LOW_COST',
          pricePerUnit: 25,
          quantityAvailable: 12,
          totalQuantity: 15,
          unit: 'LOAVES',
          status: 'ACTIVE',
          availableUntil: new Date(Date.now() + 14400000).toISOString(),
          pickupAddress: 'Artisan Bakery Depot, Indiranagar',
          pickupInstructions: 'Pick up at side counter between 4 PM and 8 PM.',
          description: 'Freshly baked artisanal sourdough and whole-wheat loaves at 75% subsidized cost.',
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyClaims = async () => {
    try {
      const res = await apiClient.get('/public-claims/my-claims');
      setMyClaims(res.data || []);
    } catch {
      setMyClaims([]);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post(`/public-listings/${selectedListing.id}/claim`, {
        quantity: Number(claimQty),
      });
      setConfirmedClaim(res.data);
      fetchListings();
      fetchMyClaims();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to claim surplus');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = listings.filter((l) => {
    const matchesSearch = l.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMode = filterMode === 'ALL' || l.mode === filterMode;
    return matchesSearch && matchesMode;
  });

  return (
    <div className="space-y-8">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">Citizen Food Rescue</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Public Surplus Marketplace</h1>
          <p className="text-xs text-slate-500">
            Reserve surplus food before expiration. 100% edible, certified safe, free or low-cost.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('BROWSE')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'BROWSE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Available Surplus ({listings.length})
          </button>
          <button
            onClick={() => setActiveTab('MY_CLAIMS')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'MY_CLAIMS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            My Reservations ({myClaims.length})
          </button>
        </div>
      </div>

      {activeTab === 'BROWSE' ? (
        <>
          {/* Search & Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 w-full">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search food by name, category, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs bg-transparent border-none focus:outline-hidden text-slate-800"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setFilterMode('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterMode === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterMode('FREE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterMode === 'FREE' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                Free Only
              </button>
              <button
                onClick={() => setFilterMode('LOW_COST')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterMode === 'LOW_COST' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                Low-Cost
              </button>
            </div>
          </div>

          {/* Listings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.length === 0 ? (
              <div className="col-span-full py-16 text-center text-slate-400 text-xs bg-white rounded-2xl border border-slate-200">
                No surplus food currently matches your filters. Please check back soon!
              </div>
            ) : (
              filtered.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        item.mode === 'FREE' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {item.mode === 'FREE' ? 'FREE SURPLUS' : `₹${item.pricePerUnit} / ${item.unit}`}
                      </span>
                      <StatusBadge status={item.status} size="sm" />
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">{item.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {item.description || 'Verified wholesome food saved from surplus inventory.'}
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs text-slate-600 border border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                        <span>Available: <strong className="text-emerald-700">{item.quantityAvailable} {item.unit}</strong> remaining</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-amber-700 font-medium">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Deadline: {new Date(item.availableUntil).toLocaleString()}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="truncate">{item.pickupAddress}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50/50 border-t border-slate-100">
                    <button
                      onClick={() => {
                        setSelectedListing(item);
                        setClaimQty(1);
                        setConfirmedClaim(null);
                        setIsClaimModalOpen(true);
                      }}
                      className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-xs transition"
                    >
                      {item.mode === 'FREE' ? 'Reserve Free Portion' : 'Place Low-Cost Order'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        /* My Claims View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              My Food Claims & Pickup Codes ({myClaims.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {myClaims.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                You haven't claimed any surplus food yet. Explore available listings above!
              </div>
            ) : (
              myClaims.map((claim) => (
                <div key={claim.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{claim.listing?.title || 'Surplus Meal'}</h3>
                    <div className="text-xs text-slate-500 mt-1">
                      Reserved Qty: <strong>{claim.quantity} portions</strong> • Mode: <span className="font-bold">{claim.mode}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Pickup Location: {claim.listing?.pickupAddress}
                    </div>
                  </div>

                  <div className="text-right bg-brand-50 p-3 rounded-xl border border-brand-200">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Your Claim Code</span>
                    <span className="font-mono text-base font-black text-brand-700">{claim.claimCode}</span>
                    <span className="block text-[10px] text-emerald-700 font-bold mt-0.5">Show at pickup</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Claim / Order Modal */}
      <Modal
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
        title={confirmedClaim ? 'Surplus Food Reserved!' : selectedListing?.mode === 'FREE' ? 'Reserve Free Surplus Food' : 'Order Low-Cost Surplus Food'}
      >
        {confirmedClaim ? (
          <div className="text-center space-y-4 py-2">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Reservation Confirmed!</h4>
              <p className="text-xs text-slate-500 mt-1">
                Present the reservation claim code below upon collection at the distribution point:
              </p>
            </div>

            <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pickup Claim Code</span>
              <div className="text-2xl font-black font-mono text-brand-600 mt-1">
                {confirmedClaim.claimCode}
              </div>
            </div>

            <div className="text-left bg-slate-50 p-3 rounded-xl text-xs space-y-1 text-slate-600">
              <p><strong>Pickup Location:</strong> {confirmedClaim.pickupAddress}</p>
              <p><strong>Available Until:</strong> {new Date(confirmedClaim.availableUntil).toLocaleString()}</p>
            </div>

            <button
              onClick={() => setIsClaimModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition"
            >
              Close & View My Reservations
            </button>
          </div>
        ) : (
          <form onSubmit={handleClaim} className="space-y-4">
            <div>
              <h4 className="font-bold text-sm text-slate-900">{selectedListing?.title}</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Location: {selectedListing?.pickupAddress}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity to Reserve ({selectedListing?.unit})
              </label>
              <input
                type="number"
                min="1"
                max={Math.min(selectedListing?.quantityAvailable || 1, selectedListing?.maxPerUser || 3)}
                value={claimQty}
                onChange={(e) => setClaimQty(Number(e.target.value))}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Max allowed: {selectedListing?.maxPerUser || 3} portions per person
              </span>
            </div>

            {selectedListing?.mode === 'LOW_COST' && (
              <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-900 font-semibold flex justify-between">
                <span>Subsidized Price Total:</span>
                <span>₹{(selectedListing.pricePerUnit || 0) * claimQty}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsClaimModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-xs transition"
              >
                {submitting ? 'Reserving...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

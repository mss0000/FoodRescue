import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { QuantityBar } from '../../../components/ui/QuantityBar';
import { ArrowLeft, Sparkles, AlertTriangle, Package, RefreshCw, ShoppingBag } from 'lucide-react';

export default function NgoInventory() {
  const [items, setItems] = useState<any[]>([]);
  const [filterExpiring, setFilterExpiring] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/inventory');
      setItems(res.data || []);
    } catch {
      // Fallback demo data
      setItems([
        {
          id: 'seed-inv-1',
          totalQuantity: 45,
          availableQuantity: 45,
          allocatedQuantity: 0,
          deliveredQuantity: 0,
          distributedQuantity: 0,
          remainingQuantity: 45,
          unit: 'MEALS',
          expiryAt: new Date(Date.now() + 18000000).toISOString(),
          status: 'AVAILABLE',
          donation: {
            foodName: 'Cooked Vegetable Biryani & Dal',
            category: 'COOKED_MEALS',
            pickupAddress: 'Grand Palace Hotel, Banquet Kitchen',
          },
        },
        {
          id: 'seed-inv-2',
          totalQuantity: 80,
          availableQuantity: 35,
          allocatedQuantity: 45,
          deliveredQuantity: 45,
          distributedQuantity: 45,
          remainingQuantity: 35,
          unit: 'MEALS',
          expiryAt: new Date(Date.now() + 7200000).toISOString(),
          status: 'PARTIALLY_ALLOCATED',
          donation: {
            foodName: 'Gourmet Sandwiches & Wraps',
            category: 'SANDWICHES',
            pickupAddress: 'Tech Park Cafe, Block 4',
          },
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const now = new Date().getTime();
  const displayedItems = filterExpiring
    ? items.filter((i) => new Date(i.expiryAt).getTime() - now < 86400000 && i.remainingQuantity > 0)
    : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Ledger</h1>
          <p className="text-xs text-slate-500">
            Real-time stock ledger of verified rescued food, tracking allocations, deliveries, and remaining balances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterExpiring(!filterExpiring)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
              filterExpiring
                ? 'bg-amber-500 border-amber-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {filterExpiring ? 'Showing Expiring Soon' : 'Filter Expiring (<24h)'}
          </button>
          <button
            onClick={fetchInventory}
            className="p-2 border border-slate-200 rounded-xl bg-white text-slate-600 hover:bg-slate-50 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {displayedItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-400 text-xs border border-slate-200">
            No inventory items found. Check verification queue for newly incoming food.
          </div>
        ) : (
          displayedItems.map((item) => {
            const isUrgent = new Date(item.expiryAt).getTime() - now < 10800000; // < 3h
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-slate-300 transition space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {item.donation?.foodName || 'Surplus Food'}
                      </h3>
                      <StatusBadge status={item.status} size="sm" />
                      {isUrgent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 animate-pulse">
                          CRITICAL EXPIRY
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pickup: {item.donation?.pickupAddress || 'Location on file'} • Expires:{' '}
                      <strong className="text-slate-700">{new Date(item.expiryAt).toLocaleString()}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to="/ngo/allocations"
                      className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Allocate
                    </Link>
                    <Link
                      to="/ngo/marketplace"
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Release Public
                    </Link>
                  </div>
                </div>

                {/* Visual Traceability breakdown */}
                <QuantityBar
                  total={item.totalQuantity}
                  allocated={item.allocatedQuantity}
                  delivered={item.deliveredQuantity}
                  distributed={item.distributedQuantity}
                  unit={item.unit}
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

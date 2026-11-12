import React from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { useApiData } from '../../../hooks/useApiData';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { QuantityBar } from '../../../components/ui/QuantityBar';
import { ArrowLeft, Sparkles, AlertTriangle, Package, RefreshCw, ShoppingBag } from 'lucide-react';

export default function NgoInventory() {
  const { data, loading, error: loadError, reload } = useApiData<any[]>(
    async () => (await apiClient.get('/inventory')).data || [],
  );
  const items = data || [];
  const [filterExpiring, setFilterExpiring] = React.useState(false);

  const now = new Date().getTime();
  const displayedItems = filterExpiring
    ? items.filter((i) => {
        const timeUntilExpiry = new Date(i.expiryAt).getTime() - now;
        return timeUntilExpiry >= 0 && timeUntilExpiry < 86400000 && i.remainingQuantity > 0;
      })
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
            onClick={reload}
            className="p-2 border border-slate-200 rounded-xl bg-white text-slate-600 hover:bg-slate-50 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4">
        {displayedItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-400 text-xs border border-slate-200">
            {loading
              ? 'Loading inventory…'
              : loadError
              ? 'Inventory could not be loaded.'
              : 'No inventory items found. Check verification queue for newly incoming food.'}
          </div>
        ) : (
          displayedItems.map((item) => {
            const timeUntilExpiry = new Date(item.expiryAt).getTime() - now;
            const isUrgent = timeUntilExpiry >= 0 && timeUntilExpiry < 10800000; // < 3h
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
                    {item.remainingQuantity > 0 && (
                      <Link
                        to={`/ngo/allocations?item=${encodeURIComponent(item.id)}`}
                        className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Allocate
                      </Link>
                    )}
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
                  remaining={item.remainingQuantity}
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

import React from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { useApiData } from '../../../hooks/useApiData';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, Truck, CheckCircle2 } from 'lucide-react';

export default function VolunteerTasks() {
  const { data, loading, error: loadError } = useApiData<{ profile: any; tasks: any[] }>(
    async () => {
      const profile = (await apiClient.get('/volunteers/profile')).data;
      const tasks = profile.verificationStatus === 'VERIFIED'
        ? (await apiClient.get('/deliveries/available')).data || []
        : [];
      return { profile, tasks };
    },
  );
  const availableTasks = data?.tasks || [];
  const isVerified = data?.profile.verificationStatus === 'VERIFIED';

  return (
    <div className="space-y-6">
      <Link to="/volunteer" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition">
        <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Volunteer Portal
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Rescue Tasks</h1>
          <p className="text-xs text-slate-500">Pick up food deliveries needed across local shelters and community centers.</p>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {!loading && data && !isVerified ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h2 className="font-bold text-amber-950">
            {data?.profile.verificationStatus === 'REJECTED' ? 'Application not approved' : 'Application awaiting NGO review'}
          </h2>
          <p className="text-sm text-amber-900 mt-1">
            Available delivery tasks will appear after the NGO approves your volunteer application.
          </p>
        </div>
      ) : (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {availableTasks.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              {loading
                ? 'Loading available tasks…'
                : loadError
                ? 'Tasks could not be loaded.'
                : 'No new unassigned tasks right now. Check back shortly as new allocations occur!'}
            </div>
          ) : (
            availableTasks.map((task) => (
              <div key={task.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900">{task.organisation?.name}</h3>
                    <StatusBadge status={task.status} size="sm" />
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Payload: <strong className="text-slate-800">{task.quantityDispatched} units</strong>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    From: {task.pickupAddress} → To: {task.deliveryAddress}
                  </div>
                </div>

                <Link
                  to="/volunteer"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs rounded-xl shadow-xs transition"
                >
                  View in My Portal
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
      )}
    </div>
  );
}

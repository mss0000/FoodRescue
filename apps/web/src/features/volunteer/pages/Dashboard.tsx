import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { useApiData } from '../../../hooks/useApiData';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import {
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  Upload,
  ShieldCheck,
  ArrowRight,
  FileCheck
} from 'lucide-react';

export default function VolunteerDashboard() {
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isPodModalOpen, setIsPodModalOpen] = useState(false);
  const [podFileUrl, setPodFileUrl] = useState('');
  const [podNotes, setPodNotes] = useState('');
  const [signatureName, setSignatureName] = useState('');

  const { data, loading, error: loadError, setData } = useApiData<{
    profile: any;
    tasks: any[];
  }>(
    async () => {
      const profile = (await apiClient.get('/volunteers/profile')).data;
      const tasks = profile.verificationStatus === 'VERIFIED'
        ? (await apiClient.get('/deliveries/my-tasks')).data || []
        : [];
      return { profile, tasks };
    },
  );
  const profile = data?.profile ?? null;
  const tasks = data?.tasks ?? [];
  const isVerified = profile?.verificationStatus === 'VERIFIED';
  const [isAvailable, setIsAvailable] = useState(false);

  // Keep the availability toggle aligned with whichever profile loaded.
  React.useEffect(() => {
    if (profile) setIsAvailable(profile.isAvailable ?? false);
  }, [profile]);

  const toggleAvailability = async () => {
    const next = !isAvailable;
    try {
      await apiClient.patch('/volunteers/availability', { isAvailable: next });
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update availability');
      return;
    }
    setIsAvailable(next);
  };

  const handleUpdateStatus = async (deliveryId: string, status: string) => {
    try {
      await apiClient.patch(`/deliveries/${deliveryId}/status`, { status });
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Status update failed');
      return;
    }
    setData((prev: any) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t: any) => (t.id === deliveryId ? { ...t, status } : t)),
          }
        : prev,
    );
  };

  const handleUploadPod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      await apiClient.post(`/deliveries/${selectedTask.id}/proof`, {
        fileUrl: podFileUrl,
        notes: podNotes,
        signatureName,
      });
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Proof submission failed');
      return;
    }
    setIsPodModalOpen(false);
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
            <span className="text-xs uppercase font-bold text-amber-600 tracking-wider">Volunteer Courier Hub</span>
            {profile && <StatusBadge status={profile.verificationStatus} size="sm" />}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {profile?.user?.name || 'Volunteer'}
          </h1>
          <p className="text-sm text-slate-500">
            {isVerified
              ? <>Vehicle: <strong>{profile?.vehicleType || 'Not provided'}</strong> • Transporting surplus food from donors to recipient shelters.</>
              : profile
                ? 'Your application details are under review.'
                : 'Volunteer profile information could not be loaded.'}
          </p>
        </div>

        {/* Availability Toggle */}
        {isVerified && (
          <button
            onClick={toggleAvailability}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-2 ${
              isAvailable
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                : 'bg-slate-200 text-slate-700 border-slate-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-white animate-pulse' : 'bg-slate-500'}`} />
            {isAvailable ? 'Status: Available for Pickups' : 'Status: Offline / Unavailable'}
          </button>
        )}
      </div>

      {/* KPI Stats */}
      {profile && !isVerified ? (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-2">
          <h2 className="font-bold text-amber-950">
            {profile?.verificationStatus === 'REJECTED' ? 'Application not approved' : 'Application awaiting NGO review'}
          </h2>
          <p className="text-sm text-amber-900">
            {profile?.verificationStatus === 'REJECTED'
              ? 'Your application was not approved. Contact the NGO if you need more information.'
              : 'Your account is created, but delivery tasks and pickup availability remain disabled until the NGO approves your application.'}
          </p>
          {profile?.identificationInfo && (
            <p className="text-xs text-amber-900">Identity information submitted: {profile.identificationInfo}</p>
          )}
          <p className="text-xs text-amber-900">
            Vehicle: {profile?.hasVehicle ? [profile.vehicleType, profile.vehicleCapacity].filter(Boolean).join(' · ') || 'Details not provided' : 'No vehicle'}
          </p>
        </section>
      ) : isVerified ? (
      <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Active Assignments"
          value={tasks.filter((t) => t.status !== 'RECEIPT_CONFIRMED').length}
          subtitle="Rescue deliveries currently in progress"
          color="amber"
          icon={<Truck className="w-5 h-5" />}
        />
        <StatCard
          title="Completed Deliveries"
          value={tasks.filter((t) => ['DELIVERED', 'RECEIPT_CONFIRMED', 'COMPLETED'].includes(t.status)).length}
          subtitle="Safe handovers verified with digital POD"
          color="emerald"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <StatCard
          title="Vehicle Type"
          value={profile?.vehicleType || 'Not provided'}
          subtitle={`Capacity: ${profile?.vehicleCapacity || 'Not provided'}`}
          color="brand"
          icon={<ShieldCheck className="w-5 h-5" />}
        />
      </div>

      {/* Active Tasks & Step Transitions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            My Delivery Tasks ({tasks.length})
          </span>
          <Link to="/volunteer/tasks" className="text-xs font-semibold text-brand-600 hover:text-brand-800">
            Browse available tasks →
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {tasks.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No tasks currently assigned. Turn on availability to receive nearby delivery requests!
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="p-6 hover:bg-slate-50/50 transition space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900">
                        Delivery to {task.organisation?.name || 'Recipient not provided'}
                      </h3>
                      <StatusBadge status={task.status} size="sm" />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Payload: <strong>{task.quantityDispatched} units</strong>
                    </p>
                  </div>

                  {/* Progressive Action Stepper */}
                  <div className="flex flex-wrap items-center gap-2">
                    {task.status === 'VOLUNTEERS_ASSIGNED' && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'READY_FOR_PICKUP')}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                      >
                        Accept Task
                      </button>
                    )}

                    {task.status === 'READY_FOR_PICKUP' && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'PICKED_UP')}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition"
                      >
                        Confirm Food Picked Up
                      </button>
                    )}

                    {task.status === 'PICKED_UP' && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'IN_TRANSIT')}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                      >
                        Start Transit
                      </button>
                    )}

                    {task.status === 'IN_TRANSIT' && (
                      <button
                        onClick={() => {
                          setSelectedTask(task);
                          setIsPodModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                      >
                        <Upload className="w-3.5 h-3.5" /> Upload Proof of Delivery (POD)
                      </button>
                    )}

                    {['DELIVERED', 'RECEIPT_CONFIRMED', 'COMPLETED'].includes(task.status) && (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Delivery Completed
                      </span>
                    )}
                  </div>
                </div>

                {/* Pickup & Dropoff Routing Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">1. Pickup Location</span>
                    <span className="font-semibold text-slate-800">{task.pickupAddress}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">2. Dropoff Destination</span>
                    <span className="font-semibold text-slate-800">{task.deliveryAddress}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      </>
      ) : null}

      {/* Proof of Delivery (POD) Modal */}
      <Modal
        isOpen={isPodModalOpen}
        onClose={() => setIsPodModalOpen(false)}
        title="Upload Digital Proof of Delivery (POD)"
      >
        <form onSubmit={handleUploadPod} className="space-y-4">
          <p className="text-xs text-slate-600">
            Confirm handover at destination <strong>{selectedTask?.organisation?.name}</strong> to close the physical transport leg.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Received By / Signature Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Sister Mary Teresa (Shelter Manager)"
              value={signatureName}
              onChange={(e) => setSignatureName(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Delivery Handover Photograph URL / Reference
            </label>
            <input
              type="text"
              placeholder="Photo URL or timestamp record"
              value={podFileUrl}
              onChange={(e) => setPodFileUrl(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Notes</label>
            <input
              type="text"
              placeholder="e.g. Handed over 45 sealed trays at kitchen entrance. Condition excellent."
              value={podNotes}
              onChange={(e) => setPodNotes(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsPodModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs transition"
            >
              Submit Proof & Complete
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

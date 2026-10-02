import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Modal } from '../../../components/ui/Modal';
import { 
  ArrowLeft, 
  Truck, 
  Users, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  UserCheck, 
  FileText 
} from 'lucide-react';

export default function NgoLogistics() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogisticsData();
  }, []);

  const fetchLogisticsData = async () => {
    setLoading(true);
    try {
      const [delRes, volRes] = await Promise.all([
        apiClient.get('/deliveries'),
        apiClient.get('/volunteers/available'),
      ]);
      setDeliveries(delRes.data || []);
      setVolunteers(volRes.data || []);
    } catch {
      // Demo mock fallback
      setDeliveries([
        {
          id: 'seed-delivery-1',
          pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
          deliveryAddress: "Sunshine Children's Home, MG Road",
          quantityDispatched: 45,
          status: 'IN_TRANSIT',
          requiredVolunteers: 1,
          organisation: { name: "Sunshine Children's Home" },
          volunteerAssignments: [
            { volunteer: { user: { name: 'Alex Rivera', phone: '+91 98888 77777' } }, status: 'ACCEPTED' }
          ],
        }
      ]);
      setVolunteers([
        { id: 'seed-vol-1', user: { name: 'Alex Rivera', phone: '+91 98888 77777' }, vehicleType: 'VAN' },
        { id: 'seed-vol-2', user: { name: 'Priya Sharma', phone: '+91 97777 66666' }, vehicleType: 'SUV' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignVolunteer = async () => {
    if (!selectedDelivery || !selectedVolunteerId) return;
    try {
      await apiClient.post(`/deliveries/${selectedDelivery.id}/assign-volunteer`, {
        volunteerId: selectedVolunteerId,
      });
      setIsAssignModalOpen(false);
      fetchLogisticsData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Assignment failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Logistics & Volunteer Dispatch</h1>
          <p className="text-xs text-slate-500">
            Dispatch verified volunteer drivers, monitor live pickups, transit, and digital proof-of-delivery uploads.
          </p>
        </div>
      </div>

      {/* Deliveries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Active Delivery Tasks ({deliveries.length})
          </span>
          <span className="text-xs text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {volunteers.length} Available Volunteers Online
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Destination Org</th>
                <th className="py-3 px-6">Pickup & Dropoff</th>
                <th className="py-3 px-6">Quantity</th>
                <th className="py-3 px-6">Assigned Driver</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    No active delivery tasks. Allocate food to generate delivery assignments!
                  </td>
                </tr>
              ) : (
                deliveries.map((del) => (
                  <tr key={del.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      {del.organisation?.name || 'Recipient Org'}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600 max-w-xs">
                      <div><strong className="text-slate-700">From:</strong> {del.pickupAddress}</div>
                      <div className="mt-0.5"><strong className="text-slate-700">To:</strong> {del.deliveryAddress}</div>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-800">
                      {del.quantityDispatched} units
                    </td>
                    <td className="py-4 px-6 text-xs">
                      {del.volunteerAssignments && del.volunteerAssignments.length > 0 ? (
                        <div>
                          <span className="font-semibold text-slate-900">
                            {del.volunteerAssignments[0].volunteer?.user?.name || 'Driver'}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {del.volunteerAssignments[0].volunteer?.user?.phone || 'No phone'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-xs">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <StatusBadge status={del.status} />
                    </td>
                    <td className="py-4 px-6 text-right">
                      {['CREATED', 'VOLUNTEERS_REQUESTED'].includes(del.status) && (
                        <button
                          onClick={() => {
                            setSelectedDelivery(del);
                            setIsAssignModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs transition"
                        >
                          Assign Volunteer
                        </button>
                      )}
                      {del.proofsOfDelivery && del.proofsOfDelivery.length > 0 && (
                        <span className="inline-flex items-center text-xs text-purple-700 font-semibold gap-1">
                          <FileText className="w-3.5 h-3.5" /> POD Verified
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Volunteer Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Delivery Volunteer"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Select an available verified volunteer courier for delivery to{' '}
            <strong>{selectedDelivery?.organisation?.name}</strong>.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Verified Volunteer *
            </label>
            <select
              value={selectedVolunteerId}
              onChange={(e) => setSelectedVolunteerId(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
            >
              <option value="">-- Choose Volunteer --</option>
              {volunteers.map((vol) => (
                <option key={vol.id} value={vol.id}>
                  {vol.user?.name} ({vol.vehicleType || 'Vehicle'} • {vol.user?.phone || 'Verified'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsAssignModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleAssignVolunteer}
              disabled={!selectedVolunteerId}
              className="px-4 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 shadow-xs transition disabled:opacity-50"
            >
              Confirm Dispatch
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

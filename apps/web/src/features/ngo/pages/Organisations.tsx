import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, Building2, CheckCircle2, XCircle, Users, MapPin } from 'lucide-react';

export default function NgoOrganisations() {
  const [organisations, setOrganisations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrganisations();
  }, []);

  const fetchOrganisations = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/organisations');
      setOrganisations(res.data || []);
    } catch {
      // Fallback demo data
      setOrganisations([
        {
          id: 'seed-org-1',
          name: "Sunshine Children's Home",
          orgType: 'ORPHANAGE',
          contactPerson: 'Sister Mary Teresa',
          phone: '+91 94444 33333',
          address: '42 Orchard Road, Bangalore',
          capacity: 65,
          verificationStatus: 'APPROVED',
          beneficiaryGroups: [{ name: 'Orphaned & destitute children', numberOfPeople: 65 }],
        },
        {
          id: 'seed-org-2',
          name: 'Hope Community Shelter',
          orgType: 'SHELTER',
          contactPerson: 'David Kumar',
          phone: '+91 93333 22222',
          address: '88 Station View, Bangalore',
          capacity: 80,
          verificationStatus: 'APPROVED',
          beneficiaryGroups: [{ name: 'Homeless adults & migrant laborers', numberOfPeople: 80 }],
        },
        {
          id: 'seed-org-3',
          name: 'Elderly Care Trust',
          orgType: 'OLD_AGE_HOME',
          contactPerson: 'Dr. Ramesh Rao',
          phone: '+91 92222 11111',
          address: '15 Peace Valley, Bangalore',
          capacity: 40,
          verificationStatus: 'PENDING',
          beneficiaryGroups: [{ name: 'Senior residents', numberOfPeople: 40 }],
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/organisations/${id}/verify`, { status });
      setOrganisations((prev) =>
        prev.map((o) => (o.id === id ? { ...o, verificationStatus: status } : o))
      );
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
          <h1 className="text-2xl font-bold text-slate-900">Recipient Organisations Directory</h1>
          <p className="text-xs text-slate-500">
            Verify shelters, orphanages, and community centers eligible for need-based food allocation.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Registered Organisations ({organisations.length})
          </span>
          <button onClick={fetchOrganisations} className="text-xs text-emerald-600 font-semibold hover:underline">
            Refresh List
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Organisation</th>
                <th className="py-3 px-6">Type</th>
                <th className="py-3 px-6">Contact & Location</th>
                <th className="py-3 px-6">Beneficiary Capacity</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {organisations.map((org) => (
                <tr key={org.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-4 px-6 font-semibold text-slate-900">
                    {org.name}
                    {org.beneficiaryGroups && org.beneficiaryGroups.length > 0 && (
                      <span className="block text-xs font-normal text-slate-400 mt-0.5">
                        Group: {org.beneficiaryGroups[0].name}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                    <span className="px-2 py-0.5 bg-slate-100 rounded-md border border-slate-200">
                      {org.orgType}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-xs text-slate-600">
                    <div>{org.contactPerson} ({org.phone})</div>
                    <div className="text-slate-400">{org.address}</div>
                  </td>
                  <td className="py-4 px-6 font-medium text-slate-800">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-purple-600" />
                      {org.capacity} People
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <StatusBadge status={org.verificationStatus || 'PENDING'} />
                  </td>
                  <td className="py-4 px-6 text-right">
                    {org.verificationStatus === 'PENDING' ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleVerify(org.id, 'APPROVED')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                        <button
                          onClick={() => handleVerify(org.id, 'REJECTED')}
                          className="px-2.5 py-1 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Verified</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

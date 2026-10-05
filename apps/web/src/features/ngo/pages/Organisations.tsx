import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { demoOrganisations } from '../../../lib/demo-data';
import { useDemoData } from '../../../hooks/useDemoData';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, Building2, CheckCircle2, XCircle, Users, MapPin } from 'lucide-react';

export default function NgoOrganisations() {
  const { demoMode } = useAuth();
  const { data, setData, reload } = useDemoData<any[]>(
    demoOrganisations,
    async () => (await apiClient.get('/organisations')).data || [],
  );
  const organisations = data || [];

  const handleVerify = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    // Demo mode has no backend to write to, so the row is updated locally to
    // demonstrate the approval flow.
    if (!demoMode) {
      try {
        await apiClient.patch(`/organisations/${id}/verify`, { status });
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Verification update failed');
        return;
      }
    }
    setData((prev: any[] | null) =>
      (prev || []).map((o) => (o.id === id ? { ...o, verificationStatus: status } : o)),
    );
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
          <button onClick={reload} className="text-xs text-emerald-600 font-semibold hover:underline">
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

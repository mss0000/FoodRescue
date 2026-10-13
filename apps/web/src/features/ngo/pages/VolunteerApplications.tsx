import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';
import { useApiData } from '../../../hooks/useApiData';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';

type VolunteerApplication = {
  id: string;
  identificationInfo: string | null;
  hasVehicle: boolean;
  vehicleType: string | null;
  vehicleCapacity: string | null;
  verificationStatus: string;
  user: { id: string; name: string; email: string; phone: string | null; createdAt: string };
};

export default function NgoVolunteerApplications() {
  const { data, setData, loading, error, reload } = useApiData<VolunteerApplication[]>(
    async () => (await apiClient.get('/volunteers')).data || [],
  );
  const applications = data || [];

  const handleReview = async (id: string, approve: boolean) => {
    try {
      await apiClient.patch(`/volunteers/${id}/verify`, { approve });
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Application review failed');
      return;
    }
    setData((current) =>
      (current || []).map((application) =>
        application.id === id
          ? { ...application, verificationStatus: approve ? 'VERIFIED' : 'REJECTED' }
          : application,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/ngo" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 mb-1">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to NGO Hub
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Volunteer Applications</h1>
          <p className="text-xs text-slate-500">Review applicant-provided details and approve or reject pending couriers.</p>
        </div>
        <button onClick={reload} className="text-xs text-emerald-600 font-semibold hover:underline">Refresh applications</button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {loading && !data ? (
        <p className="p-8 text-center text-sm text-slate-500">Loading volunteer applications…</p>
      ) : applications.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-sm text-slate-500">
          No volunteer applications have been submitted.
        </div>
      ) : (
        <div className="grid gap-4">
          {applications.map((application) => (
            <article key={application.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-slate-900">{application.user.name}</h2>
                    <StatusBadge status={application.verificationStatus} />
                  </div>
                  <p className="text-sm text-slate-600">{application.user.email} · {application.user.phone || 'No phone provided'}</p>
                  <p className="text-xs text-slate-500">
                    Applied {new Date(application.user.createdAt).toLocaleDateString()}
                  </p>
                  <div className="pt-2 text-sm text-slate-700">
                    <p className="font-semibold text-xs uppercase tracking-wide text-slate-500">Identity information</p>
                    <p className="mt-1 whitespace-pre-wrap">{application.identificationInfo || 'Not provided'}</p>
                  </div>
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold">Vehicle:</span>{' '}
                    {application.hasVehicle
                      ? [application.vehicleType, application.vehicleCapacity].filter(Boolean).join(' · ') || 'Details not provided'
                      : 'No vehicle'}
                  </p>
                </div>
                {application.verificationStatus === 'PENDING' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleReview(application.id, true)}
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleReview(application.id, false)}
                      className="px-3 py-2 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

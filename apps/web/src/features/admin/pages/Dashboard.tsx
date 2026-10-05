import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { StatCard } from '../../../components/ui/StatCard';
import { Modal } from '../../../components/ui/Modal';
import { ShieldCheck, Users, FileText, AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'USERS' | 'LOGS' | 'COMPLAINTS'>('USERS');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // Suspension is destructive and, for the suspended user, unrecoverable — so it is
  // gated behind a confirmation dialog that names the account being suspended.
  const [pendingSuspend, setPendingSuspend] = useState<any>(null);
  const [suspending, setSuspending] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  // The admin panel is reachable only in non-demo mode (see the login page), so it
  // always shows genuine database rows. There is deliberately NO demo fallback
  // here: an administrator must never review fabricated accounts.
  const fetchAdminData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [uRes, aRes, cRes] = await Promise.all([
        apiClient.get('/admin/users'),
        apiClient.get('/admin/audit-logs'),
        apiClient.get('/admin/complaints'),
      ]);
      setUsers(uRes.data || []);
      setAuditLogs(aRes.data || []);
      setComplaints(cRes.data || []);
    } catch (error) {
      setUsers([]);
      setAuditLogs([]);
      setComplaints([]);
      setLoadError('Could not load administration statistics. Check your connection and try again.');
      console.error('Failed to load admin dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  const isSelf = (target: any) => Boolean(currentUser?.id) && target?.id === currentUser?.id;

  const applyStatus = async (target: any, status: 'ACTIVE' | 'SUSPENDED') => {
    setActionError('');
    await apiClient.patch(`/admin/users/${target.id}/status`, { status });
    setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, status } : u)));
  };

  const handleToggleUserStatus = async (target: any) => {
    // Suspend is the destructive direction: confirm it (and let the dialog explain the
    // consequences). Reactivating is the recovery path, so it applies straight away.
    if (target.status === 'ACTIVE') {
      setActionError('');
      setPendingSuspend(target);
      return;
    }

    try {
      await applyStatus(target, 'ACTIVE');
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Could not reactivate this account.');
    }
  };

  const confirmSuspend = async () => {
    if (!pendingSuspend) return;
    setSuspending(true);
    try {
      await applyStatus(pendingSuspend, 'SUSPENDED');
      setPendingSuspend(null);
    } catch (err: any) {
      // Keep the dialog open so the reason (already suspended / last admin / offline)
      // is readable instead of silently closing.
      setActionError(err?.response?.data?.message || 'Could not suspend this account.');
    } finally {
      setSuspending(false);
    }
  };

  const closeSuspendDialog = () => {
    if (suspending) return;
    setPendingSuspend(null);
    setActionError('');
  };

  return (
    <div className="space-y-8">
      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {actionError && !pendingSuspend && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </p>
      )}

      <div>
        <span className="text-xs uppercase font-bold text-purple-600 tracking-wider">Platform Administration</span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Platform Governance Control</h1>
        <p className="text-xs text-slate-500">
          User account audits, role compliance, system integrity logs, and complaint resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Registered Users"
          value={users.length}
          subtitle="Across all 6 stakeholder roles"
          color="purple"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="System Audit Events"
          value={auditLogs.length}
          subtitle="Immutable ledger logs recorded"
          color="brand"
          icon={<FileText className="w-5 h-5" />}
        />
        <StatCard
          title="Complaints / Tickets"
          value={complaints.length}
          subtitle="Feedback & safety inquiries"
          color="amber"
          icon={<AlertCircle className="w-5 h-5" />}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('USERS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'USERS' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              User Directory ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('LOGS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'LOGS' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Audit Trail ({auditLogs.length})
            </button>
          </div>
        </div>

        {activeTab === 'USERS' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">User Name</th>
                  <th className="py-3 px-6">Email</th>
                  <th className="py-3 px-6">Role</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">{u.name}</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{u.email}</td>
                    <td className="py-3.5 px-6">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-6"><StatusBadge status={u.status} size="sm" /></td>
                    <td className="py-3.5 px-6 text-right">
                      {isSelf(u) ? (
                        <span
                          title="You cannot suspend your own account — you would be signed out immediately and could not restore it."
                          className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-400 cursor-not-allowed"
                        >
                          Suspend
                        </span>
                      ) : (
                        <button
                          onClick={() => handleToggleUserStatus(u)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            u.status === 'ACTIVE'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white text-slate-500 font-bold uppercase text-[11px] border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Timestamp</th>
                  <th className="py-3 px-6">Action</th>
                  <th className="py-3 px-6">Entity</th>
                  <th className="py-3 px-6">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 font-bold text-slate-800 text-xs">{log.action}</td>
                    <td className="py-3.5 px-6 text-xs text-slate-600">{log.entity || log.entityType} ({log.entityId})</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{log.user?.email || 'System Worker'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Suspend confirmation — suspension signs the user out immediately and only an
          administrator can undo it, so the target account is named before committing. */}
      <Modal
        isOpen={Boolean(pendingSuspend)}
        onClose={closeSuspendDialog}
        title="Suspend this account?"
      >
        {pendingSuspend && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">{pendingSuspend.name}</p>
              <p className="text-xs text-slate-500">{pendingSuspend.email}</p>
              <span className="mt-1.5 inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                {pendingSuspend.role}
              </span>
            </div>

            <p className="text-sm text-slate-600">
              This account will be signed out immediately — every subsequent request fails with
              <span className="font-semibold"> “Account is unavailable” </span>
              until an administrator reactivates it.
            </p>

            {pendingSuspend.role === 'PLATFORM_ADMIN' && (
              <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This is a platform administrator. If it is the last active one the request will be
                  rejected, because nobody would be left able to restore access.
                </span>
              </div>
            )}

            {actionError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeSuspendDialog}
                disabled={suspending}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSuspend}
                disabled={suspending}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50"
              >
                {suspending ? 'Suspending…' : 'Yes, suspend account'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

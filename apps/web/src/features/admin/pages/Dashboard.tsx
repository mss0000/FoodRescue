import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { StatCard } from '../../../components/ui/StatCard';
import { Modal } from '../../../components/ui/Modal';
import { Users, FileText, AlertCircle, AlertTriangle, Eye, Pencil, Trash2, KeyRound, Copy } from 'lucide-react';
import { AdminUserDetailsModal } from '../components/AdminUserDetailsModal';

export default function AdminDashboard() {
  const { user: currentUser, logout } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'USERS' | 'LOGS' | 'RESET_REQUESTS'>('USERS');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [resetRequests, setResetRequests] = useState<any[]>([]);
  const [issuedResetCode, setIssuedResetCode] = useState<{ requestId: string; code: string; expiresAt: string } | null>(null);
  const [copyError, setCopyError] = useState('');
  // Suspension is destructive and, for the suspended user, unrecoverable — so it is
  // gated behind a confirmation dialog that names the account being suspended.
  const [pendingSuspend, setPendingSuspend] = useState<any>(null);
  const [pendingDelete, setPendingDelete] = useState<any>(null);
  const [requestToIssue, setRequestToIssue] = useState<any>(null);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [startEditingUser, setStartEditingUser] = useState(false);
  const [suspending, setSuspending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    setLoadError('');
    const results = await Promise.allSettled([
      apiClient.get('/admin/users'),
      apiClient.get('/admin/audit-logs'),
      apiClient.get('/admin/complaints'),
      apiClient.get('/admin/password-reset-requests'),
    ]);
    const failedData: string[] = [];
    const [usersResult, auditResult, complaintsResult, resetRequestsResult] = results;

    if (usersResult.status === 'fulfilled') {
      setUsers(usersResult.value.data || []);
    } else {
      failedData.push('users');
      console.error('Failed to load admin users', usersResult.reason);
    }
    if (auditResult.status === 'fulfilled') {
      setAuditLogs(auditResult.value.data || []);
    } else {
      failedData.push('audit logs');
      console.error('Failed to load admin audit logs', auditResult.reason);
    }
    if (complaintsResult.status === 'fulfilled') {
      setComplaints(complaintsResult.value.data || []);
    } else {
      failedData.push('complaints');
      console.error('Failed to load admin complaints', complaintsResult.reason);
    }
    if (resetRequestsResult.status === 'fulfilled') {
      setResetRequests(resetRequestsResult.value.data || []);
    } else {
      failedData.push('password reset requests');
      console.error('Failed to load admin password reset requests', resetRequestsResult.reason);
    }

    const failures = results.filter((result) => result.status === 'rejected');
    const statuses = failures.map((result: any) => result.reason?.response?.status).filter(Boolean);
    if (statuses.some((status) => status === 401 || status === 403)) {
      logout();
      setLoadError('Your sign-in has expired or this account no longer has administrator access. Sign in again with the administrator account.');
      setLoading(false);
      return;
    }

    if (failedData.length > 0) {
      const hasServerResponse = failures.some((result: any) => result.reason?.response);
      setLoadError(
        hasServerResponse
          ? `Could not load ${failedData.join(', ')}. The server returned an error; check the backend logs and try again.`
          : `Could not reach the backend while loading ${failedData.join(', ')}. Check that the backend is running and the web app's API URL is correct.`,
      );
    }
    setLoading(false);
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

  const updateUserList = (updated: any) => {
    setUsers((previous) => previous.map((user) => (user.id === updated.id ? updated : user)));
    setSelectedUser(null);
    setStartEditingUser(false);
  };

  const handleVerification = async (target: any, status: string) => {
    setActionError('');
    try {
      const response = await apiClient.patch(`/admin/users/${target.id}/verification`, { status });
      setUsers((previous) => previous.map((user) => {
        if (user.id !== target.id) return user;
        if (user.role === 'REGISTERED_ORGANISATION') {
          return { ...user, organisation: { ...user.organisation, verificationStatus: response.data.verificationStatus } };
        }
        return { ...user, volunteerProfile: { ...user.volunteerProfile, verificationStatus: response.data.verificationStatus } };
      }));
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Could not update verification status.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setActionError('');
    setDeleting(true);
    try {
      await apiClient.delete(`/admin/users/${pendingDelete.id}`);
      setUsers((previous) => previous.filter((user) => user.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Could not delete this account.');
    } finally {
      setDeleting(false);
    }
  };

  const verificationStatus = (target: any) =>
    target.role === 'REGISTERED_ORGANISATION'
      ? target.organisation?.verificationStatus
      : target.role === 'VOLUNTEER'
        ? target.volunteerProfile?.verificationStatus
        : null;

  const issueResetCode = async () => {
    if (!requestToIssue || !identityVerified) return;
    setActionError('');
    setCopyError('');
    try {
      const response = await apiClient.post(
        `/admin/password-reset-requests/${requestToIssue.id}/issue`,
        { identityVerified: true },
      );
      setIssuedResetCode(response.data);
      setResetRequests((previous) => previous.map((item) =>
        item.id === requestToIssue.id ? { ...item, status: 'ISSUED', issuedAt: new Date().toISOString(), expiresAt: response.data.expiresAt } : item,
      ));
      setRequestToIssue(null);
      setIdentityVerified(false);
    } catch (error: any) {
      setActionError(error?.response?.data?.message || 'Could not issue a password reset code.');
    }
  };

  const copyResetCode = async () => {
    if (!issuedResetCode) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(issuedResetCode.code);
    } catch {
      setCopyError('Could not copy automatically. Select and copy the code manually.');
    }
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
          Stakeholder accounts and profiles, account verification, activity records, and system oversight.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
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
        <StatCard
          title="Password Reset Requests"
          value={resetRequests.filter((request) => request.status === 'PENDING').length}
          subtitle="Public user requests awaiting review"
          color="amber"
          icon={<KeyRound className="w-5 h-5" />}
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
            <button
              onClick={() => setActiveTab('RESET_REQUESTS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'RESET_REQUESTS' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Password Reset ({resetRequests.filter((request) => request.status === 'PENDING').length})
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
                  <th className="py-3 px-6 text-right">Management</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">Loading registered accounts…</td></tr>
                ) : users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      {u.role === 'PLATFORM_ADMIN' ? 'Admin' : u.name}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{u.email}</td>
                    <td className="py-3.5 px-6">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-6"><StatusBadge status={u.status} size="sm" /></td>
                    <td className="py-3.5 px-6">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setStartEditingUser(false); setSelectedUser(u); }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        <button
                          type="button"
                          onClick={() => { setStartEditingUser(true); setSelectedUser(u); }}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        {['REGISTERED_ORGANISATION', 'VOLUNTEER'].includes(u.role) && verificationStatus(u) !== 'APPROVED' && verificationStatus(u) !== 'VERIFIED' && (
                          <button
                            type="button"
                            onClick={() => handleVerification(u, u.role === 'VOLUNTEER' ? 'VERIFIED' : 'APPROVED')}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Verify
                          </button>
                        )}
                        {['REGISTERED_ORGANISATION', 'VOLUNTEER'].includes(u.role) && verificationStatus(u) !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => handleVerification(u, 'REJECTED')}
                            className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                          >
                            Reject
                          </button>
                        )}
                        {isSelf(u) ? (
                          <span title="You cannot suspend your own account." className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-400">
                            Your account
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                              u.status === 'ACTIVE'
                                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                        {!isSelf(u) && (
                          <button
                            type="button"
                            onClick={() => { setActionError(''); setPendingDelete(u); }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'LOGS' ? (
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
        ) : (
          <div className="space-y-4 p-5">
            <p className="text-xs leading-5 text-slate-600">
              Reset codes are one-time, expire after 30 minutes, and are never saved in the audit log. Share issued codes with users through a verified, private channel.
            </p>
            {actionError && !pendingSuspend && !pendingDelete && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>
            )}
            {resetRequests.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                No open public-user password reset requests.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Public user</th>
                      <th className="px-4 py-3">Requested</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Expires</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resetRequests.map((request) => (
                      <tr key={request.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{request.user.name}</p>
                          <p className="text-xs text-slate-500">{request.user.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{new Date(request.createdAt).toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                            request.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {request.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {request.expiresAt ? new Date(request.expiresAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => { setRequestToIssue(request); setIdentityVerified(false); setActionError(''); }}
                            disabled={request.status === 'ISSUED'}
                            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Issue one-time code
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(requestToIssue)}
        onClose={() => { setRequestToIssue(null); setIdentityVerified(false); }}
        title="Verify user before issuing reset code"
      >
        {requestToIssue && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">{requestToIssue.user.name}</p>
              <p className="text-xs text-slate-500">{requestToIssue.user.email}</p>
            </div>
            <p className="text-sm leading-6 text-slate-600">
              Confirm the requester’s identity using an independently verified contact method before generating the one-time reset code. Never send a code to an unverified requester.
            </p>
            {actionError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {actionError}
              </p>
            )}
            <label className="flex items-start gap-2 text-xs leading-5 text-slate-700">
              <input
                type="checkbox"
                checked={identityVerified}
                onChange={(event) => setIdentityVerified(event.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              I independently verified this user’s identity.
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setRequestToIssue(null); setIdentityVerified(false); }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={issueResetCode}
                disabled={!identityVerified}
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Verify and issue code
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(issuedResetCode)}
        onClose={() => { setIssuedResetCode(null); setCopyError(''); }}
        title="One-time password reset code"
      >
        {issuedResetCode && (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-slate-600">
              Share this code with the verified user through a private channel. It expires at{' '}
              <strong>{new Date(issuedResetCode.expiresAt).toLocaleString()}</strong>. This code will not be shown again.
            </p>
            <input
              readOnly
              aria-label="One-time password reset code"
              value={issuedResetCode.code}
              onFocus={(event) => event.currentTarget.select()}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
            />
            {copyError && <p role="alert" className="text-xs text-rose-700">{copyError}</p>}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={copyResetCode}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
              >
                <Copy className="h-3.5 w-3.5" /> Copy code
              </button>
            </div>
          </div>
        )}
      </Modal>

      <AdminUserDetailsModal
        user={selectedUser}
        onClose={() => { setSelectedUser(null); setStartEditingUser(false); }}
        onSaved={updateUserList}
        startEditing={startEditingUser}
      />

      <Modal
        isOpen={Boolean(pendingDelete)}
        onClose={() => !deleting && setPendingDelete(null)}
        title="Permanently delete this account?"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">{pendingDelete.name}</p>
              <p className="text-xs text-slate-500">{pendingDelete.email}</p>
              <span className="mt-1.5 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                {pendingDelete.role}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              This permanently removes the account and its login profile. Related rescue or complaint records are protected; if they exist, the server will refuse deletion and ask you to suspend the account instead.
            </p>
            {actionError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {actionError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Permanently delete'}
              </button>
            </div>
          </div>
        )}
      </Modal>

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

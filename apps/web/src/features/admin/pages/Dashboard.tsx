import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../app/auth-context';
import { apiClient } from '../../../services/api-client';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { StatCard } from '../../../components/ui/StatCard';
import { ShieldCheck, Users, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AdminDashboard() {
  const { demoMode } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'USERS' | 'LOGS' | 'COMPLAINTS'>('USERS');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchAdminData();
  }, [demoMode]);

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
      if (demoMode) {
        setUsers([
          { id: '1', name: 'Antonio Rossi', email: 'donor@bistro.com', role: 'DONOR', status: 'ACTIVE' },
          { id: '2', name: 'Marcus Sterling', email: 'ngo@shareplate.org', role: 'CENTRAL_NGO', status: 'ACTIVE' },
          { id: '3', name: 'Sister Mary Teresa', email: 'org@sunshine.org', role: 'REGISTERED_ORGANISATION', status: 'ACTIVE' },
          { id: '4', name: 'Alex Rivera', email: 'volunteer@rivera.com', role: 'VOLUNTEER', status: 'ACTIVE' },
        ]);
        setAuditLogs([
          { id: '1', action: 'DONATION_VERIFIED', entityType: 'DONATION', entityId: 'seed-donation-1', createdAt: new Date().toISOString() },
          { id: '2', action: 'ALLOCATION_COMPLETED', entityType: 'ALLOCATION', entityId: 'seed-alloc-1', createdAt: new Date(Date.now() - 3600000).toISOString() },
        ]);
        return;
      }

      setUsers([]);
      setAuditLogs([]);
      setComplaints([]);
      setLoadError('Could not load administration statistics. Check your connection and try again.');
      console.error('Failed to load admin dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const next = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiClient.patch(`/admin/users/${userId}/status`, { status: next });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: next } : u)));
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Status update failed');
    }
  };

  return (
    <div className="space-y-8">
      {loadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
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
                      <button
                        onClick={() => handleToggleUserStatus(u.id, u.status)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                          u.status === 'ACTIVE'
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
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
                    <td className="py-3.5 px-6 text-xs text-slate-600">{log.entityType} ({log.entityId})</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{log.user?.email || 'System Worker'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

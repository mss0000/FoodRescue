// FR9 — approve/reject/suspend registered organisations.
import { useEffect, useState } from 'react';
import { apiClient } from '../../../services/api-client';

export default function Organisations() {
  const [orgs, setOrgs] = useState<any[]>([]);

  useEffect(() => {
    apiClient.get('/organisations').then((r) => setOrgs(r.data)).catch(() => {});
  }, []);

  const act = async (id: string, action: 'approve' | 'reject' | 'suspend') => {
    await apiClient.patch(`/organisations/${id}/${action}`);
    setOrgs((prev) => prev.map((o) => (o.id === id ? { ...o, status: action.toUpperCase() } : o)));
  };

  return (
    <div>
      <h1>Registered Organisations</h1>
      <ul>
        {orgs.map((o) => (
          <li key={o.id}>
            {o.name} — {o.status}
            <button onClick={() => act(o.id, 'approve')}>Approve</button>
            <button onClick={() => act(o.id, 'reject')}>Reject</button>
            <button onClick={() => act(o.id, 'suspend')}>Suspend</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

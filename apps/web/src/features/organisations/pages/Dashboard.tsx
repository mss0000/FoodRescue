// Registered organisation home — mirrors GET /allocations/organisation/:id.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';

export default function Dashboard() {
  const [allocations, setAllocations] = useState<any[]>([]);
  const organisationId = 'TODO-org-id'; // TODO: from logged-in ORG_REPRESENTATIVE profile

  useEffect(() => {
    apiClient.get(`/allocations/organisation/${organisationId}`).then((r) => setAllocations(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      <h1>My Allocations</h1>
      <ul>
        {allocations.map((a) => <li key={a.id}>Allocation: {a.quantity} units</li>)}
      </ul>
      <Link to="/organisation/requests">Raise a food requirement</Link>
    </div>
  );
}

// FR20 — NGO operator landing page, links into every sub-section below.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../services/api-client';

export default function Dashboard() {
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    apiClient.get('/reports/summary').then((r) => setSummary(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      <h1>NGO Dashboard</h1>
      {summary && (
        <ul>
          <li>Total food donated: {summary.totalFoodDonated}</li>
          <li>Registered organisations: {summary.registeredOrganisations}</li>
          <li>Active volunteers: {summary.activeVolunteers}</li>
          <li>Completed pickups: {summary.completedPickups}</li>
          <li>Completed deliveries: {summary.completedDeliveries}</li>
        </ul>
      )}
      <nav>
        <Link to="/ngo/donations">Verification queue</Link>
        <Link to="/ngo/inventory">Inventory</Link>
        <Link to="/ngo/organisations">Organisations</Link>
        <Link to="/ngo/allocations">Allocations</Link>
        <Link to="/ngo/logistics">Logistics</Link>
        <Link to="/ngo/marketplace">Marketplace</Link>
      </nav>
    </div>
  );
}

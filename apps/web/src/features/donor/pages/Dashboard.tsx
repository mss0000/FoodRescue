// Donor home — quick links + recent donations. Mirrors donation.service.ts.listMine().
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';

export default function Dashboard() {
  const [donations, setDonations] = useState<any[]>([]);

  useEffect(() => {
    donationService.listMine().then(setDonations).catch(() => {});
  }, []);

  return (
    <div>
      <h1>My Donations</h1>
      <Link to="/donor/donations/new">New donation</Link>
      <ul>
        {donations.slice(0, 5).map((d) => (
          <li key={d.id}><Link to={`/donor/donations/${d.id}`}>{d.foodName} — {d.status}</Link></li>
        ))}
      </ul>
      <Link to="/donor/donations">View all</Link>
    </div>
  );
}

// FR3 — full donation history list (as opposed to Dashboard.tsx's 5-item preview).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';

export default function Donations() {
  const [donations, setDonations] = useState<any[]>([]);

  useEffect(() => {
    donationService.listMine().then(setDonations).catch(() => {});
  }, []);

  return (
    <div>
      <h1>All My Donations</h1>
      <ul>
        {donations.map((d) => (
          <li key={d.id}>
            <Link to={`/donor/donations/${d.id}`}>{d.foodName} — {d.quantity}{d.unit} — {d.status}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

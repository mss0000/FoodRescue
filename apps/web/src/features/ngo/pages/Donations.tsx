// FR4 — verification queue. Mirrors donation.service.ts.pendingQueue()/verify().
import { useEffect, useState } from 'react';
import { donationService } from '../../../services/donation.service';

export default function Donations() {
  const [pending, setPending] = useState<any[]>([]);

  useEffect(() => {
    donationService.pendingQueue().then(setPending).catch(() => {});
  }, []);

  const verify = async (id: string, accept: boolean) => {
    await donationService.verify(id, accept, accept ? undefined : 'Not suitable');
    setPending((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <div>
      <h1>Verification Queue</h1>
      <ul>
        {pending.map((d) => (
          <li key={d.id}>
            {d.foodName} — {d.quantity}{d.unit}
            <button onClick={() => verify(d.id, true)}>Accept</button>
            <button onClick={() => verify(d.id, false)}>Reject</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

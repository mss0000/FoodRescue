// FR11/FR12 — view allocation + delivery status, confirm receipt (BR8).
import { useEffect, useState } from 'react';
import { apiClient } from '../../../services/api-client';
import { logisticsService } from '../../../services/logistics.service';

export default function Allocations() {
  const [allocations, setAllocations] = useState<any[]>([]);
  const organisationId = 'TODO-org-id';

  useEffect(() => {
    apiClient.get(`/allocations/organisation/${organisationId}`).then((r) => setAllocations(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      <h1>Allocations & Deliveries</h1>
      <ul>
        {allocations.map((a) => (
          <li key={a.id}>
            Quantity {a.quantity}
            {/* TODO: only show once delivery.status === 'DELIVERED' */}
            <button onClick={() => logisticsService.confirmReceipt(a.deliveryId)}>Confirm receipt</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// FR7/FR12 — accept task, progress through pickup/delivery lifecycle, upload proof.
import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { logisticsService } from '../../../services/logistics.service';

export default function TaskDetails() {
  const { id } = useParams(); // pickupId or deliveryId — TODO: distinguish via task type
  const [status, setStatus] = useState('ASSIGNED');

  const advance = async (next: string) => {
    if (!id) return;
    await logisticsService.updatePickupStatus(id, next);
    setStatus(next);
  };

  return (
    <div>
      <p>Status: {status}</p>
      {/* TODO: proper state-machine-driven buttons (ACCEPTED -> EN_ROUTE -> ARRIVED -> PICKED_UP) */}
      <button onClick={() => advance('ACCEPTED')}>Accept</button>
      <button onClick={() => advance('EN_ROUTE')}>En route</button>
      <button onClick={() => advance('ARRIVED')}>Arrived</button>
      <button onClick={() => advance('PICKED_UP')}>Mark picked up</button>
      {/* TODO: proof upload input -> POST /uploads, then attach url to the status update */}
    </div>
  );
}

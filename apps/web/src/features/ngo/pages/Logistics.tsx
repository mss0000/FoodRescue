// FR6/FR12 — assign volunteers to pickups/deliveries.
import { useState } from 'react';
import { logisticsService } from '../../../services/logistics.service';

export default function Logistics() {
  const [donationId, setDonationId] = useState('');
  const [allocationId, setAllocationId] = useState('');
  const [organisationId, setOrganisationId] = useState('');

  return (
    <div>
      <h1>Logistics</h1>
      <section>
        <h2>Assign pickup</h2>
        <input placeholder="Donation id" value={donationId} onChange={(e) => setDonationId(e.target.value)} />
        <button onClick={() => logisticsService.assignPickup(donationId)}>Assign volunteer</button>
      </section>
      <section>
        <h2>Create delivery</h2>
        <input placeholder="Allocation id" value={allocationId} onChange={(e) => setAllocationId(e.target.value)} />
        <input placeholder="Organisation id" value={organisationId} onChange={(e) => setOrganisationId(e.target.value)} />
        <button onClick={() => logisticsService.createDelivery(allocationId, organisationId)}>Create delivery</button>
      </section>
    </div>
  );
}

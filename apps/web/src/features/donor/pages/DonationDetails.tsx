// FR3/FR4 — single donation detail + status. TODO: allow edit while status is
// CREATED/PENDING_VERIFICATION (donation.service.ts.update()).
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';

export default function DonationDetails() {
  const { id } = useParams();
  const [donation, setDonation] = useState<any>(null);

  useEffect(() => {
    if (id) donationService.getOne(id).then(setDonation).catch(() => {});
  }, [id]);

  if (!donation) return <p>Loading...</p>;

  return (
    <div>
      <h1>{donation.foodName}</h1>
      <p>Status: {donation.status}</p>
      <p>Quantity: {donation.quantity} {donation.unit}</p>
      <p>Pickup: {donation.pickupAddress}</p>
      {donation.rejectionReason && <p>Rejected: {donation.rejectionReason}</p>}
      {/* TODO: image gallery from donation.images */}
    </div>
  );
}

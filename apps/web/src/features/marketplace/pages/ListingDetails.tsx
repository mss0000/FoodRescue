// FR15 — single listing detail + claim/order action.
import { useParams } from 'react-router-dom';
import { useState } from 'react';
import { marketplaceService } from '../../../services/marketplace.service';

export default function ListingDetails() {
  const { id } = useParams();
  const [quantity, setQuantity] = useState('1');

  const claim = async () => {
    if (!id) return;
    await marketplaceService.claim(id, Number(quantity));
  };

  const order = async () => {
    if (!id) return;
    await marketplaceService.order(id, Number(quantity));
    // TODO: redirect to a payment step before calling order() for LOW_COST listings
  };

  return (
    <div>
      <h1>Listing {id}</h1>
      <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      {/* TODO: only show the button matching this listing's mode (FREE -> claim, LOW_COST -> order) */}
      <button onClick={claim}>Claim (free)</button>
      <button onClick={order}>Order (paid)</button>
    </div>
  );
}

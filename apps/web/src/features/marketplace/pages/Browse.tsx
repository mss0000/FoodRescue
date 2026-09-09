// FR14/FR19 — public browse page (no auth). Public-facing landing, similar in spirit to
// foodrescuemap.in's public listing/map view.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { marketplaceService } from '../../../services/marketplace.service';

export default function Browse() {
  const [listings, setListings] = useState<any[]>([]);

  useEffect(() => {
    marketplaceService.browse().then(setListings).catch(() => {});
  }, []);

  return (
    <div>
      <h1>SharePlate — Surplus Food Near You</h1>
      {/* TODO: search/filter bar (FR19: location, food type, availability) */}
      {/* TODO: MapView alongside/instead of this list */}
      <ul>
        {listings.map((l) => (
          <li key={l.id}>
            <Link to={`/listings/${l.id}`}>
              {l.mode === 'FREE' ? 'FREE' : `₹${l.pricePerUnit}/unit`} — qty {l.quantity} — until {new Date(l.availableUntil).toLocaleString()}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

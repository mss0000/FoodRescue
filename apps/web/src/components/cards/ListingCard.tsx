// TODO: public marketplace listing card — image, FREE/₹price badge, quantity, countdown
// to availableUntil. Used on Browse.tsx (features/marketplace/pages).
export function ListingCard({ listing }: { listing: any }) {
  return (
    <div>
      <p>{listing.mode === 'FREE' ? 'FREE' : `₹${listing.pricePerUnit}/unit`}</p>
      <p>Qty: {listing.quantity}</p>
    </div>
  );
}

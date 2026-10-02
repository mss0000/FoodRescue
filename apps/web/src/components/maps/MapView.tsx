// TODO: map component (Leaflet/Google Maps) for pickup-location picking (FR3),
// browse-by-location (FR19), and live volunteer tracking (FR17).
export function MapView({ lat, lng }: { lat?: number; lng?: number }) {
  return <div>Map placeholder {lat && lng ? `(${lat}, ${lng})` : ''}</div>;
}

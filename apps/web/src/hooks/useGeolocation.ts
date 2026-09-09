// Used by donor pickup-location picker (FR3) and volunteer live-location sender (FR17).
import { useEffect, useState } from 'react';

export function useGeolocation() {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => setError(err.message),
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return { position, error };
}

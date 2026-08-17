/**
 * Location utilities — GPS detection + reverse geocode + haversine
 * DEVSTATE: geo.ts created 2026-07-17
 */

export interface UserLocation {
  lat: number;
  lng: number;
  label: string; // human-readable area name
}

/** Request GPS, reverse-geocode to area name. Returns null if denied/unavailable. */
export async function detectLocation(): Promise<UserLocation | null> {
  if (!navigator.geolocation) return null;

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const label = await reverseGeocode(lat, lng);
        resolve({ lat, lng, label });
      },
      () => resolve(null),
      { timeout: 6000, maximumAge: 5 * 60 * 1000 }
    );
  });
}

/** OpenStreetMap Nominatim reverse geocode — free, no API key needed */
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=14`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    const data = await res.json();
    const addr = data.address ?? {};
    // Return neighbourhood → suburb → city_district → city, whichever is most specific
    return (
      addr.neighbourhood ||
      addr.suburb ||
      addr.city_district ||
      addr.town ||
      addr.city ||
      'Near you'
    );
  } catch {
    return 'Near you';
  }
}

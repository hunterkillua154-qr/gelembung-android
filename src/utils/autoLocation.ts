// Automatic geolocation, distance calculation, and Indonesian timezone resolution

const AUTO_LOCATION_KEY = 'tumbuh_auto_location_v1';

export function loadAutoLocationEnabled(): boolean {
  try {
    const raw = localStorage.getItem(AUTO_LOCATION_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveAutoLocationEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_LOCATION_KEY, String(enabled));
  } catch {
    // Ignore storage error
  }
}

export function getIndonesiaTimezoneFromLon(lon: number): string {
  if (lon >= 126.0) return 'Asia/Jayapura';
  if (lon >= 115.0) return 'Asia/Makassar';
  return 'Asia/Jakarta';
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function reverseGeocodeCityDistrict(
  lat: number,
  lon: number
): Promise<{ city: string; district: string } | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&accept-language=id`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: {
        city?: string;
        town?: string;
        municipality?: string;
        county?: string;
        state_district?: string;
        suburb?: string;
        city_district?: string;
        village?: string;
        neighbourhood?: string;
        state?: string;
      };
    };
    const a = data.address;
    if (!a) return null;
    const city =
      a.city ||
      a.town ||
      a.municipality ||
      a.county ||
      a.state_district ||
      a.state ||
      'Lokasi Terdeteksi';
    const district =
      a.city_district ||
      a.suburb ||
      a.village ||
      a.neighbourhood ||
      'Area Terdeteksi';
    return { city, district };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

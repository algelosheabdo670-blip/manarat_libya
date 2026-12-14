import { Coordinates, Qibla } from 'adhan';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

export function calculateQiblaBearing(lat: number, lng: number): number {
  const bearing = Qibla(new Coordinates(lat, lng));
  return ((bearing % 360) + 360) % 360;
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (KAABA_LAT - lat) * rad;
  const dLng = (KAABA_LNG - lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(KAABA_LAT * rad) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function describeBearingAr(deg: number): string {
  if (deg >= 337.5 || deg < 22.5) return 'شمالاً';
  if (deg < 67.5) return 'شمال شرق';
  if (deg < 112.5) return 'شرقاً';
  if (deg < 157.5) return 'جنوب شرق';
  if (deg < 202.5) return 'جنوباً';
  if (deg < 247.5) return 'جنوب غرب';
  if (deg < 292.5) return 'غرباً';
  return 'شمال غرب';
}

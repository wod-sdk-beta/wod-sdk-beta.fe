import type { LatLng } from './models/Coordinates';

/** The IUGG mean Earth radius (m), the sphere distances are measured on. */
export const EarthRadiusMetres = 6_371_008.8;

/** Radians per degree. */
const DegreesToRadians = Math.PI / 180;

/** Checks whether all four coordinates are finite. */
function isMeasurable(a: LatLng, b: LatLng): boolean {
  return (
    Number.isFinite(a.latitude) &&
    Number.isFinite(a.longitude) &&
    Number.isFinite(b.latitude) &&
    Number.isFinite(b.longitude)
  );
}

/**
 * Measures the great-circle distance between two points (m); `NaN` for a non-finite coordinate.
 *
 * @param a One point.
 * @param b The other point.
 * @remarks Spherical, so up to about 0.5% off a geodesic: for proximity and sorting, not surveying.
 */
export function distanceBetween(a: LatLng, b: LatLng): number {
  if (!isMeasurable(a, b)) return Number.NaN;

  const latitudeA = a.latitude * DegreesToRadians;
  const latitudeB = b.latitude * DegreesToRadians;
  const halfLatitudeDelta = ((b.latitude - a.latitude) * DegreesToRadians) / 2;
  const halfLongitudeDelta = ((b.longitude - a.longitude) * DegreesToRadians) / 2;

  const chord =
    Math.sin(halfLatitudeDelta) ** 2 + Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(halfLongitudeDelta) ** 2;

  const clamped = Math.min(1, Math.max(0, chord));
  return 2 * EarthRadiusMetres * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
}

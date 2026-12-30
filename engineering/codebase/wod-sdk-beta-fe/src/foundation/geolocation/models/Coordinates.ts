import { readMember } from '../../errors/ErrorLike';

/** Defines a point on a sphere, what `distanceBetween` accepts. */
export interface LatLng {
  /** Degrees north of the equator; negative is south. */
  readonly latitude: number;

  /** Degrees east of the prime meridian; negative is west. */
  readonly longitude: number;
}

/** Defines one fix's spatial data, the platform's `GeolocationCoordinates`. */
export interface Coordinates extends LatLng {
  /** The radius of the 95% confidence circle (m). */
  readonly accuracy: number;

  /** Metres above the WGS-84 ellipsoid; `null` where unmeasured. */
  readonly altitude: number | null;

  /** The confidence interval of `altitude` (m); `null` without one. */
  readonly altitudeAccuracy: number | null;

  /** Degrees clockwise from true north; `null` when still or unmeasured. */
  readonly heading: number | null;

  /** Metres per second over ground; `null` where unmeasured. */
  readonly speed: number | null;
}

/** Defines a complete fix: where the device was, and when. */
export interface Position extends Coordinates {
  /** When the fix was taken, in epoch milliseconds. */
  readonly timestamp: number;
}

/** Reads a finite number off `source`, else `null`. */
function readFiniteNumber(source: unknown, key: string): number | null {
  const value = readMember(source, key);
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * @internal Converts the platform's position into a plain `Position`, or `null` without a usable fix.
 *
 * @param raw The value handed to a success callback.
 * @remarks Latitude, longitude and accuracy are required; an unreadable timestamp becomes `Date.now()`.
 */
export function toPosition(raw: unknown): Position | null {
  const coords = readMember(raw, 'coords');
  if (typeof coords !== 'object' || coords === null) return null;

  const latitude = readFiniteNumber(coords, 'latitude');
  const longitude = readFiniteNumber(coords, 'longitude');
  const accuracy = readFiniteNumber(coords, 'accuracy');
  if (latitude === null || longitude === null || accuracy === null) return null;

  return {
    latitude,
    longitude,
    accuracy,
    altitude: readFiniteNumber(coords, 'altitude'),
    altitudeAccuracy: readFiniteNumber(coords, 'altitudeAccuracy'),
    heading: readFiniteNumber(coords, 'heading'),
    speed: readFiniteNumber(coords, 'speed'),
    timestamp: readFiniteNumber(raw, 'timestamp') ?? Date.now(),
  };
}

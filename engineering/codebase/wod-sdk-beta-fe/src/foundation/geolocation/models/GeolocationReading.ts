import type { Position } from './Coordinates';
import { PositionFailureCode } from '../PositionFailureCode';
import type { PositionReadResult } from '../PositionMapping';
import { PositionStatus } from '../PositionStatus';

/** Defines where a geolocation reading stands: the two waiting states and the outcomes. */
export const GeolocationState = {
  /** Refers to nothing requested yet. */
  Idle: 'idle',

  /** Refers to a request in flight, perhaps behind the permission prompt. */
  Locating: 'locating',
  ...PositionStatus,
} as const;

export type GeolocationState = (typeof GeolocationState)[keyof typeof GeolocationState];

/** Defines the reading `useGeolocation` and `useWatchPosition` expose. */
export interface GeolocationReading {
  /** The lifecycle state, the one switch for the UI. */
  readonly status: GeolocationState;

  /** The last successful fix, kept through a later failure; `null` before the first. */
  readonly position: Position | null;

  /** The error behind `failed`, else `null`. */
  readonly error: Error | null;
}

/** The starting reading: nothing requested. */
export const IdleGeolocationReading: GeolocationReading = {
  status: GeolocationState.Idle,
  position: null,
  error: null,
};

/**
 * @internal Folds one result into the reading.
 *
 * @param previous The reading, whose `position` carries a past fix forward.
 * @param result The outcome to apply.
 */
export function applyPositionResult(previous: GeolocationReading, result: PositionReadResult): GeolocationReading {
  return {
    status: result.ok ? PositionStatus.Ok : result.failure.code,
    position: result.ok ? result.value : previous.position,
    error: !result.ok && result.failure.code === PositionFailureCode.Failed ? result.failure.error : null,
  };
}

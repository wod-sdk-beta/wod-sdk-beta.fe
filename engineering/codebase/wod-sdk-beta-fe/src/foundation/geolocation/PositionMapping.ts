import type { PositionReadResult } from './models/PositionReadResult';

import { toError } from '../errors';
import { readMember } from '../errors/ErrorLike';

import { toPosition } from './models/Coordinates';
import { PositionFailureCode } from './PositionFailureCode';

/** `GeolocationPositionError.PERMISSION_DENIED`. */
const PermissionDeniedCode = 1;

/** `GeolocationPositionError.POSITION_UNAVAILABLE`. */
const PositionUnavailableCode = 2;

/** `GeolocationPositionError.TIMEOUT`. */
const TimeoutCode = 3;

/** The message of the error for a position with no readable coordinates. */
export const UnreadablePositionMessage = 'Geolocation reported a position with no readable coordinates.';
export type { PositionFailure } from './models/PositionFailure';
export type { PositionReadResult } from './models/PositionReadResult';

/** Defines the tuning of a position request: the platform's `PositionOptions`, durations named in ms. */
export interface PositionRequestOptions {
  /** Asks for the best fix, such as GPS: slower and harder on the battery. */
  readonly enableHighAccuracy?: boolean;

  /** The wait for a fix (ms) before `timeout`; unset waits forever, and a cold GPS fix can take 30s. */
  readonly timeoutMs?: number;

  /** The age a cached fix may have (ms); the platform's 0 always reads a new one. */
  readonly maximumAgeMs?: number;
}

/** @internal Writes the tuning under the platform's names; an unset member takes the platform's default. */
export function toPositionOptions(options: PositionRequestOptions | undefined): PositionOptions | undefined {
  return (
    options && {
      enableHighAccuracy: options.enableHighAccuracy,
      timeout: options.timeoutMs,
      maximumAge: options.maximumAgeMs,
    }
  );
}

/**
 * @internal Translates an error callback's value into a result; a hostile object degrades to `failed`.
 *
 * @param raw The value handed to the error callback.
 */
export function toPositionResult(raw: unknown): PositionReadResult {
  switch (readMember(raw, 'code')) {
    case PermissionDeniedCode:
      return { ok: false, failure: { code: PositionFailureCode.Denied } };
    case PositionUnavailableCode:
      return { ok: false, failure: { code: PositionFailureCode.Unavailable } };
    case TimeoutCode:
      return { ok: false, failure: { code: PositionFailureCode.Timeout } };
    default:
      return { ok: false, failure: { code: PositionFailureCode.Failed, error: toError(raw) } };
  }
}

/**
 * @internal Translates a success callback's value into a result; an unreadable position is `failed`.
 *
 * @param raw The value handed to the success callback.
 */
export function toPositionSuccess(raw: unknown): PositionReadResult {
  const position = toPosition(raw);
  if (position === null)
    return { ok: false, failure: { code: PositionFailureCode.Failed, error: new Error(UnreadablePositionMessage) } };
  return { ok: true, value: position };
}

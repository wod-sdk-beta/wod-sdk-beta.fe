import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import type { Position } from '../models/Coordinates';
import { getCurrentPosition } from '../GetCurrentPosition';
import {
  applyPositionResult,
  IdleGeolocationReading,
  GeolocationState,
  type GeolocationReading,
} from '../models/GeolocationReading';
import { PositionFailureCode } from '../PositionFailureCode';
import type { PositionRequestOptions, PositionReadResult } from '../PositionMapping';

/** Defines what `useGeolocation` returns: the reading plus the request that refreshes it. */
export interface GeolocationControls {
  /** The lifecycle state, the one switch for the UI. */
  readonly status: ComputedRef<GeolocationState>;

  /** The last successful fix, kept through a later failure; `null` before the first. */
  readonly position: ComputedRef<Position | null>;

  /** The error behind `failed`, else `null`. */
  readonly error: ComputedRef<Error | null>;

  /** Whether a request is in flight, for a button's disabled or spinner state. */
  readonly isLocating: ComputedRef<boolean>;

  /**
   * Requests a fix into the state and returns it; never rejects. Call it in a user gesture.
   *
   * @param overrides Options for this call only, replacing the composable's.
   */
  readonly request: (overrides?: PositionRequestOptions) => Promise<PositionReadResult>;
}

/**
 * Exposes the position as reactive state with an on-demand `request`; nothing is asked on mount.
 *
 * @param options The options of each request, read at call time.
 */
export function useGeolocation(options?: MaybeRefOrGetter<PositionRequestOptions | undefined>): GeolocationControls {
  const reading: ShallowRef<GeolocationReading> = shallowRef(IdleGeolocationReading);

  /** Only the newest request may write the state. */
  let latestRequest = 0;
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
    latestRequest++;
  });

  const request = async (overrides?: PositionRequestOptions): Promise<PositionReadResult> => {
    if (disposed) return { ok: false, failure: { code: PositionFailureCode.Unsupported } };
    latestRequest += 1;
    const token = latestRequest;

    reading.value = { ...reading.value, status: GeolocationState.Locating };

    const result = await getCurrentPosition(overrides ?? toValue(options));

    if (token === latestRequest) reading.value = applyPositionResult(reading.value, result);
    return result;
  };

  return {
    status: computed(() => reading.value.status),
    position: computed(() => reading.value.position),
    error: computed(() => reading.value.error),
    isLocating: computed(() => reading.value.status === GeolocationState.Locating),
    request,
  };
}

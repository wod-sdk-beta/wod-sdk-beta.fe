import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

import {
  applyPositionResult,
  GeolocationState,
  IdleGeolocationReading,
  type GeolocationReading,
} from '../models/GeolocationReading';
import type { PositionRequestOptions } from '../PositionMapping';
import { watchPosition } from '../WatchPosition';

/**
 * Watches the position while the scope lives; idle under SSR and until the watch starts.
 *
 * @param options Accuracy, timeout and cache age; a changed value restarts the watch.
 */
export function useWatchPosition(
  options?: MaybeRefOrGetter<PositionRequestOptions | undefined>,
): Readonly<ShallowRef<GeolocationReading>> {
  const reading: ShallowRef<GeolocationReading> = shallowRef(IdleGeolocationReading);

  let dispose: (() => void) | undefined;

  function stop(): void {
    dispose?.();
    dispose = undefined;
  }

  function start(): void {
    stop();
    reading.value = { ...reading.value, status: GeolocationState.Locating };

    const resolved = toValue(options);
    dispose = watchPosition(
      (result) => {
        reading.value = applyPositionResult(reading.value, result);
      },
      {
        enableHighAccuracy: resolved?.enableHighAccuracy,
        timeoutMs: resolved?.timeoutMs,
        maximumAgeMs: resolved?.maximumAgeMs,
      },
    );
  }

  onClientReady(start);
  // Three getters, not one tuple: a new options object with the same values must not restart the watch.
  watch(
    [
      () => toValue(options)?.enableHighAccuracy,
      () => toValue(options)?.timeoutMs,
      () => toValue(options)?.maximumAgeMs,
    ],
    start,
  );
  onScopeDispose(stop);

  return reading;
}

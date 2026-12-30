import { toError } from '../errors';

import { geolocationApi } from './CanLocate';
import { PositionFailureCode } from './PositionFailureCode';
import {
  toPositionOptions,
  toPositionResult,
  toPositionSuccess,
  type PositionRequestOptions,
  type PositionReadResult,
} from './PositionMapping';

/** Defines the receiver of a watch: each new fix or failure. */
export type PositionHandler = (result: PositionReadResult) => void;

/**
 * Watches the position and calls `handler` on each fix and failure; always call the returned disposer.
 *
 * @param handler The receiver; its throw is swallowed.
 * @param options Accuracy, timeout and cache age.
 * @remarks Without the API it emits `unsupported` once, synchronously.
 */
export function watchPosition(handler: PositionHandler, options?: PositionRequestOptions): () => void {
  let disposed = false;
  let watchId: number | undefined;

  /** Hands the subscriber a result, swallowing its throw and ignoring emissions after disposal. */
  const emit = (result: PositionReadResult): void => {
    if (disposed) return;
    try {
      handler(result);
    } catch {
      // The subscriber threw: no exception may escape into a platform callback.
    }
  };

  const api = geolocationApi();
  if (api === undefined || typeof api.watchPosition !== 'function') {
    emit({ ok: false, failure: { code: PositionFailureCode.Unsupported } });
    return () => {
      disposed = true;
    };
  }

  try {
    const id: unknown = api.watchPosition(
      (raw) => emit(toPositionSuccess(raw)),
      (error) => emit(toPositionResult(error)),
      toPositionOptions(options),
    );
    // A non-number id is dropped, so `clearWatch` never gets a value it cannot act on.
    if (typeof id === 'number') watchId = id;
  } catch (error) {
    emit({ ok: false, failure: { code: PositionFailureCode.Failed, error: toError(error) } });
  }

  return () => {
    if (disposed) return;
    disposed = true;

    if (watchId === undefined) return;
    const id = watchId;
    // Cleared first, so a throwing `clearWatch` cannot run twice.
    watchId = undefined;

    try {
      if (typeof api.clearWatch === 'function') api.clearWatch(id);
    } catch {
      // No working `clearWatch`; emissions have stopped either way.
    }
  };
}

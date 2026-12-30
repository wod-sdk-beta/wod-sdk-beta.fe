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

/**
 * Reads the current position once; never rejects. Call it in a user gesture: the first call prompts.
 *
 * @param options Accuracy, timeout and cache age.
 */
export function getCurrentPosition(options?: PositionRequestOptions): Promise<PositionReadResult> {
  const api = geolocationApi();
  if (api === undefined) return Promise.resolve({ ok: false, failure: { code: PositionFailureCode.Unsupported } });

  return new Promise<PositionReadResult>((resolve) => {
    let settled = false;

    /** Resolves with the first answer and ignores later ones. */
    const settle = (result: PositionReadResult): void => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    try {
      api.getCurrentPosition(
        (raw) => settle(toPositionSuccess(raw)),
        (error) => settle(toPositionResult(error)),
        toPositionOptions(options),
      );
    } catch (error) {
      // The API is there but threw at once, as some engines do in an insecure context.
      settle({ ok: false, failure: { code: PositionFailureCode.Failed, error: toError(error) } });
    }
  });
}

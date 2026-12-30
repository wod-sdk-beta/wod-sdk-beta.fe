import { ResultExtensions } from '../results';
import { isRecord } from '../results/IsRecord';
import { ApiFailureCode, ApiFailureFactory } from './ApiFailure';
import type { ApiDecoder } from './CreateApiClient';
import type { ApiWarned, ApiWarning } from './models/ApiWarning';

/** Reads one warning; `null` when a required member is not text. */
function toWarning(value: unknown): ApiWarning | null {
  if (!isRecord(value)) return null;
  const { property, message, code, severity } = value;
  if (typeof property !== 'string' || typeof message !== 'string' || typeof code !== 'string') return null;
  return { property, message, code, severity: typeof severity === 'string' ? severity : 'warning' };
}

/**
 * Builds a decoder of the `{ data, warnings }` envelope; request it with `unwrap: false`.
 *
 * @param decodeData The decoder of `data`; missing `warnings` read as none.
 */
export function decodeWarned<T>(decodeData: ApiDecoder<T>): ApiDecoder<ApiWarned<T>> {
  return (value) => {
    if (!isRecord(value) || !Object.hasOwn(value, 'data'))
      return ResultExtensions.fail(ApiFailureFactory.create(ApiFailureCode.Protocol));
    const raw = value['warnings'] ?? [];
    if (!Array.isArray(raw)) return ResultExtensions.fail(ApiFailureFactory.create(ApiFailureCode.Protocol));
    const warnings = raw.map(toWarning);
    if (warnings.some((warning) => warning === null))
      return ResultExtensions.fail(ApiFailureFactory.create(ApiFailureCode.Protocol));
    const data = decodeData(value['data']);
    return data.ok ? ResultExtensions.ok({ data: data.value, warnings: warnings as ReadonlyArray<ApiWarning> }) : data;
  };
}

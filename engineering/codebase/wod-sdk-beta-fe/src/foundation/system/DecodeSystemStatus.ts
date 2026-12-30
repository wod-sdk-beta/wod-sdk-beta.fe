import { ApiFailureCode, ApiFailureFactory, type ApiFailure } from '../http/ApiFailure';
import { isRecord } from '../results/IsRecord';
import type { Result } from '../results';
import { fail, ok } from '../results/ResultExtensions';
import type { SystemStatus } from './SystemStatus';

/** Checks for a member the endpoint may leave unset: text, `null` or absent. */
function isOptionalText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

/** Creates the refusal of a body that is not a status. */
function refuse(): Result<never, ApiFailure> {
  return fail(ApiFailureFactory.create(ApiFailureCode.Protocol));
}

/** Decodes the status body, bare or under `data`, keeping a host's own members; another shape is `protocol`. */
export function decodeSystemStatus(body: unknown): Result<SystemStatus, ApiFailure> {
  // The endpoint writes the status bare; a host that wraps every response writes it under `data`.
  const status = isRecord(body) && !Object.hasOwn(body, 'service') ? body['data'] : body;
  if (!isRecord(status)) return refuse();
  const { commit, builtAt, ...members } = status;
  const isNamed = [members['service'], members['status'], members['version']].every((text) => typeof text === 'string');
  if (!isNamed || !isOptionalText(commit) || !isOptionalText(builtAt)) return refuse();
  return ok({ ...members, ...(commit != null && { commit }), ...(builtAt != null && { builtAt }) } as SystemStatus);
}

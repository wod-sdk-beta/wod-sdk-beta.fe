import type { Result } from '../results';
import { fail, ok } from '../results/ResultExtensions';
import { isRecord } from '../results/IsRecord';
import { ApiFailureCode, ApiFailureFactory, type ApiFailure } from './ApiFailure';

/** Defines how a success body is opened and a non-success body becomes a failure. */
export interface ResponseEnvelope {
  /** Returns the payload of a success body. */
  readonly unwrap: (parsed: unknown, response: Response) => Result<unknown, ApiFailure>;
  /** Builds the failure of a non-success answer. */
  readonly toFailure: (parsed: unknown, response: Response) => ApiFailure;
}

/** Requires a JSON object with its own `data` member. */
export const wodEnvelope: ResponseEnvelope = {
  unwrap: (parsed, response) =>
    isRecord(parsed) && Object.hasOwn(parsed, 'data')
      ? ok(parsed['data'])
      : fail(ApiFailureFactory.create(ApiFailureCode.Protocol, response)),
  toFailure: (parsed, response) =>
    ApiFailureFactory.create(ApiFailureCode.Http, response, isRecord(parsed) ? parsed : null),
};

/** Leaves a value without an envelope unchanged. */
export const rawEnvelope: ResponseEnvelope = {
  unwrap: (parsed) => ok(parsed),
  toFailure: (_parsed, response) => ApiFailureFactory.create(ApiFailureCode.Http, response),
};

/** Opens `data` when the object has one of its own, else leaves the value. */
export const optionalEnvelope: ResponseEnvelope = {
  unwrap: (parsed) => ok(isRecord(parsed) && Object.hasOwn(parsed, 'data') ? parsed['data'] : parsed),
  toFailure: (parsed, response) =>
    ApiFailureFactory.create(ApiFailureCode.Http, response, isRecord(parsed) ? parsed : null),
};

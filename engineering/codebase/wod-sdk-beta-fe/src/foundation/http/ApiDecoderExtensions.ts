import { isThenable } from '../async/IsThenable';
import { ResultExtensions } from '../results';
import type { StandardSchemaV1 } from '../validators/StandardSchema';
import { ApiFailureCode, ApiFailureFactory } from './ApiFailure';
import type { ApiDecoder } from './CreateApiClient';

/** Defines the options of a decoder built from a schema. */
export interface ApiSchemaDecoderOptions {
  /** Receives the issues of a rejected payload, for a log line and never for display. */
  readonly onIssues?: (issues: ReadonlyArray<StandardSchemaV1.Issue>) => void;
}

/** Extends `ApiDecoder` with decoders built from validation schemas. */
export const ApiDecoderExtensions = {
  /**
   * Wraps a Standard Schema as an endpoint decoder; a rejected payload is a `protocol` failure.
   *
   * @param schema A synchronous schema; one that returns a promise throws a `TypeError`.
   * @param options Where the issues go.
   */
  fromSchema<TSchema extends StandardSchemaV1>(
    schema: TSchema,
    options: ApiSchemaDecoderOptions = {},
  ): ApiDecoder<StandardSchemaV1.InferOutput<TSchema>> {
    return (value) => {
      const outcome = schema['~standard'].validate(value);
      if (isThenable(outcome)) {
        // Settle the abandoned validation quietly; the caller learns of the misuse from the throw below.
        Promise.resolve(outcome).then(undefined, () => undefined);
        throw new TypeError(
          `ApiDecoderExtensions.fromSchema needs a synchronous schema; the ${schema['~standard'].vendor} schema returned a promise.`,
        );
      }
      if (outcome.issues === undefined)
        return ResultExtensions.ok(outcome.value as StandardSchemaV1.InferOutput<TSchema>);
      options.onIssues?.(outcome.issues);
      return ResultExtensions.fail(ApiFailureFactory.create(ApiFailureCode.Protocol));
    };
  },
} as const;

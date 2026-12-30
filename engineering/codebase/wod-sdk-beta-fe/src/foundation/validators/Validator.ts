// The validator every builder returns: immutable chains over one parse function, each a Standard Schema.

import { isExactNumber } from '../numbers/ExactNumberRegistry';
import { ValidationCode } from './RuleCodes';
import type { StandardSchemaV1 } from './StandardSchema';
import { invalid, valid, type PathSegmentKey, type ValidatorParseResult } from './ValidationOutcome';

/** Defines a parse of the value at a path; an expected failure is a result, a code bug throws. */
export type ParseFn<TOutput> = (value: unknown, path: ReadonlyArray<PathSegmentKey>) => ValidatorParseResult<TOutput>;

/** The `vendor` of every validator's Standard Schema props. */
export const ValidationVendor = 'wod-beta';

/** The root path, frozen because issues hold it by reference. */
const RootPath: ReadonlyArray<PathSegmentKey> = Object.freeze([]);

/** Defines the output type of a validator. */
export type Infer<TValidator> = TValidator extends { readonly __output: infer TOutput } ? TOutput : never;

/** Defines the input type of a validator, before transforms and defaults. */
export type InferInput<TValidator> = TValidator extends { readonly __input: infer TInput } ? TInput : never;

/** Converts a result into the Standard Schema shape, which has no slot for the rule code. */
export function toStandardResult<TOutput>(result: ValidatorParseResult<TOutput>): StandardSchemaV1.Result<TOutput> {
  if (result.ok) return { value: result.value };
  return { issues: result.failure.issues.map((issue) => ({ message: issue.message, path: issue.path })) };
}

/** Validates one shape of value; build one with `string()`, `object()` and the other builders. */
export class Validator<TOutput, TInput = TOutput> implements StandardSchemaV1<TInput, TOutput> {
  /** Carries the output type for `Infer`; type-only. */
  declare readonly __output: TOutput;
  /** Carries the input type for `InferInput`; type-only. */
  declare readonly __input: TInput;

  /** The name of the accepted shape, used in messages. */
  readonly typeName: string;

  /** The Standard Schema props, so any consumer of the spec takes the validator as it is. */
  readonly '~standard': StandardSchemaV1.Props<TInput, TOutput>;

  /** The parse function this validator wraps. */
  protected readonly parseFn: ParseFn<TOutput>;

  /** Wraps a parse function under a display name; prefer the builders. */
  constructor(typeName: string, parseFn: ParseFn<TOutput>) {
    this.typeName = typeName;
    this.parseFn = parseFn;
    this['~standard'] = {
      version: 1,
      vendor: ValidationVendor,
      // Synchronous, so a form gets its errors in the tick of the change.
      validate: (value: unknown) => toStandardResult(this.validate(value)),
    };
  }

  /** Validates `value` from the root. */
  validate(value: unknown): ValidatorParseResult<TOutput> {
    return this.parseAt(value, RootPath);
  }

  /** Validates `value` as found at `path`, so nested issues carry their full address. */
  parseAt(value: unknown, path: ReadonlyArray<PathSegmentKey>): ValidatorParseResult<TOutput> {
    return this.parseFn(value, path);
  }

  /** Accepts `undefined` as well. */
  optional(): Validator<TOutput | undefined, TInput | undefined> {
    return new Validator<TOutput | undefined, TInput | undefined>(`${this.typeName} | undefined`, (value, path) =>
      value === undefined ? valid(undefined) : this.parseAt(value, path),
    );
  }

  /** Accepts `null` as well. */
  nullable(): Validator<TOutput | null, TInput | null> {
    return new Validator<TOutput | null, TInput | null>(`${this.typeName} | null`, (value, path) =>
      value === null ? valid(null) : this.parseAt(value, path),
    );
  }

  /**
   * Substitutes a scalar or an `ExactNumber` for `undefined`, never for `null`.
   *
   * @remarks A mutable default needs `defaultFactory`.
   */
  default(fallback: Exclude<TOutput, undefined>): Validator<Exclude<TOutput, undefined>, TInput | undefined> {
    if (
      (typeof fallback === 'object' && fallback !== null && !isExactNumber(fallback)) ||
      typeof fallback === 'function'
    )
      throw new TypeError('Use defaultFactory for object or function defaults.');
    return this.defaultFactory(() => fallback);
  }

  /** Substitutes a new value for each `undefined`; the factory must return a defined one. */
  defaultFactory(
    create: () => Exclude<TOutput, undefined>,
  ): Validator<Exclude<TOutput, undefined>, TInput | undefined> {
    const fallback = (): Exclude<TOutput, undefined> => {
      const value = create();
      if (value === undefined) throw new TypeError('A default factory must return a defined value.');
      return value;
    };
    return new Validator<Exclude<TOutput, undefined>, TInput | undefined>(
      `${this.typeName} (default)`,
      (value, path) => {
        if (value === undefined) return valid(fallback());

        const result = this.parseAt(value, path);
        if (!result.ok) return result;

        // A `.transform` can still yield `undefined`, which the fallback covers too.
        return valid((result.value === undefined ? fallback() : result.value) as Exclude<TOutput, undefined>);
      },
    );
  }

  /**
   * Adds a check that runs on an accepted value and keeps the validator's class.
   *
   * @param params The rule's operands for a message catalogue, never the rejected value.
   */
  refine(
    check: (value: TOutput) => boolean,
    message: string,
    code: string = ValidationCode.Custom,
    params?: Readonly<Record<string, unknown>>,
  ): this {
    return this.derive((value, path) => {
      const result = this.parseAt(value, path);
      if (!result.ok) return result;

      const passed = check(result.value);
      return passed ? result : invalid([{ path, message, code, params }]);
    });
  }

  /** Maps an accepted value; the result is a plain `Validator`, without the subclass methods. */
  transform<TNext>(map: (value: TOutput) => TNext): Validator<TNext, TInput> {
    return new Validator<TNext, TInput>(this.typeName, (value, path) => {
      const result = this.parseAt(value, path);
      if (!result.ok) return result;

      return valid(map(result.value));
    });
  }

  /** Rebuilds this validator's own class around a parse function, so subclass methods stay chainable. */
  protected derive(parseFn: ParseFn<TOutput>): this {
    const Ctor = this.constructor as new (typeName: string, parseFn: ParseFn<TOutput>) => this;
    return new Ctor(this.typeName, parseFn);
  }
}

/** Returns a validator as a bare Standard Schema object. */
export function toStandardSchema<TOutput, TInput>(
  validator: Validator<TOutput, TInput>,
): StandardSchemaV1<TInput, TOutput> {
  return { '~standard': validator['~standard'] };
}

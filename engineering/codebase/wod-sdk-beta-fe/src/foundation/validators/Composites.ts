// Structural validators. Each reports every failing member; `union` reports one issue naming the branches.

import { isRecord } from '../results/IsRecord';
import { ValidationCode, ValidationUnit } from './RuleCodes';
import { Validator, type Infer, type InferInput } from './Validator';
import { describeType, invalid, valid, type ValidationIssue, type ValidatorParseResult } from './ValidationOutcome';

/** Defines a validator per property name. */
export type ObjectShape = Readonly<Record<string, Validator<unknown>>>;

/** Flattens an intersection into one readable object type. */
type Prettify<T> = { [K in keyof T]: T[K] };

/** The keys whose validator admits `undefined`, optional on the output. */
type OptionalKeys<TShape extends ObjectShape> = {
  [K in keyof TShape]-?: undefined extends Infer<TShape[K]> ? K : never;
}[keyof TShape];

/** The keys whose validator requires a value. */
type RequiredKeys<TShape extends ObjectShape> = Exclude<keyof TShape, OptionalKeys<TShape>>;

/** Defines the object a shape validates to; an `.optional()` member becomes an optional property. */
export type InferObject<TShape extends ObjectShape> = Prettify<
  { [K in RequiredKeys<TShape>]: Infer<TShape[K]> } & {
    [K in OptionalKeys<TShape>]?: Infer<TShape[K]>;
  }
>;

/** Defines the tuple a list of validators validates to. */
export type InferTuple<TValidators extends ReadonlyArray<unknown>> = {
  -readonly [K in keyof TValidators]: Infer<TValidators[K]>;
};

/** Defines the input of a shape, whose optional and defaulted members may be left out. */
export type InferObjectInput<TShape extends ObjectShape> = Prettify<
  { [K in keyof TShape as undefined extends InferInput<TShape[K]> ? never : K]: InferInput<TShape[K]> } & {
    [K in keyof TShape as undefined extends InferInput<TShape[K]> ? K : never]?: InferInput<TShape[K]>;
  }
>;
/** Defines the input tuple of a list of validators. */
export type InferTupleInput<TValidators extends ReadonlyArray<unknown>> = {
  -readonly [K in keyof TValidators]: InferInput<TValidators[K]>;
};

/** Validates an array, with the length refinements. */
export class ArrayValidator<TItem, TItemInput = TItem> extends Validator<Array<TItem>, Array<TItemInput>> {
  /** Requires at least `limit` items. */
  min(limit: number, message?: string): this {
    return this.refine(
      (value) => value.length >= limit,
      message ?? `must have at least ${limit} item${limit === 1 ? '' : 's'}`,
      ValidationCode.Min,
      { min: limit, unit: ValidationUnit.Items },
    );
  }

  /** Requires at most `limit` items. */
  max(limit: number, message?: string): this {
    return this.refine(
      (value) => value.length <= limit,
      message ?? `must have at most ${limit} item${limit === 1 ? '' : 's'}`,
      ValidationCode.Max,
      { max: limit, unit: ValidationUnit.Items },
    );
  }

  /** Requires exactly `exact` items. */
  length(exact: number, message?: string): this {
    return this.refine(
      (value) => value.length === exact,
      message ?? `must have exactly ${exact} item${exact === 1 ? '' : 's'}`,
      ValidationCode.Length,
      { length: exact, unit: ValidationUnit.Items },
    );
  }
}

/** Writes an own data property: assigning a `__proto__` key would set the prototype instead. */
function defineOwn(target: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
}

/** Validates an object against a shape; unknown keys are stripped. */
export function object<TShape extends ObjectShape>(
  shape: TShape,
  message?: string,
): Validator<InferObject<TShape>, InferObjectInput<TShape>> {
  const entries = Object.entries(shape);

  return new Validator<InferObject<TShape>, InferObjectInput<TShape>>('object', (value, path) => {
    if (!isRecord(value)) {
      return invalid([
        { path, message: message ?? `expected object, received ${describeType(value)}`, code: ValidationCode.Type },
      ]);
    }

    const output: Record<string, unknown> = {};
    const issues: Array<ValidationIssue> = [];

    for (const [key, validator] of entries) {
      const present = Object.hasOwn(value, key);
      const result = validator.parseAt(present ? value[key] : undefined, [...path, key]);
      if (!result.ok) {
        issues.push(...result.failure.issues);
        continue;
      }
      // An absent optional key stays absent, so `in` and merges read it as absent.
      if (result.value === undefined && !present) continue;
      defineOwn(output, key, result.value);
    }

    return issues.length > 0 ? invalid(issues) : valid(output as InferObject<TShape>);
  });
}

/** Validates every item against `item`, reporting each failure at its own index. */
export function array<TItem, TItemInput>(
  item: Validator<TItem, TItemInput>,
  message?: string,
): ArrayValidator<TItem, TItemInput> {
  return new ArrayValidator<TItem, TItemInput>(`${item.typeName}[]`, (value, path) => {
    if (!Array.isArray(value)) {
      return invalid([
        { path, message: message ?? `expected array, received ${describeType(value)}`, code: ValidationCode.Type },
      ]);
    }

    const items: ReadonlyArray<unknown> = value;
    const output: Array<TItem> = [];
    const issues: Array<ValidationIssue> = [];

    for (const [index, entry] of items.entries()) {
      const result = item.parseAt(entry, [...path, index]);
      if (result.ok) output.push(result.value);
      else issues.push(...result.failure.issues);
    }

    return issues.length > 0 ? invalid(issues) : valid(output);
  });
}

/** Validates every own enumerable value of an object; the keys are not validated. */
export function record<TValue, TInput>(
  value: Validator<TValue, TInput>,
  message?: string,
): Validator<Record<string, TValue>, Record<string, TInput>> {
  return new Validator<Record<string, TValue>, Record<string, TInput>>(`record<${value.typeName}>`, (input, path) => {
    if (!isRecord(input)) {
      return invalid([
        { path, message: message ?? `expected object, received ${describeType(input)}`, code: ValidationCode.Type },
      ]);
    }

    const output: Record<string, TValue> = {};
    const issues: Array<ValidationIssue> = [];

    for (const [key, entry] of Object.entries(input)) {
      const result = value.parseAt(entry, [...path, key]);
      if (result.ok) defineOwn(output as Record<string, unknown>, key, result.value);
      else issues.push(...result.failure.issues);
    }

    return issues.length > 0 ? invalid(issues) : valid(output);
  });
}

/** Accepts what any one validator accepts, the first match winning; a failure is one issue. */
export function union<const TValidators extends ReadonlyArray<Validator<unknown>>>(
  validators: TValidators,
  message?: string,
): Validator<Infer<TValidators[number]>, InferInput<TValidators[number]>> {
  const label = validators.map((validator) => validator.typeName).join(' | ');

  return new Validator<Infer<TValidators[number]>, InferInput<TValidators[number]>>(
    label,
    (value, path): ValidatorParseResult<Infer<TValidators[number]>> => {
      for (const validator of validators) {
        const result = validator.parseAt(value, path);
        if (result.ok) return valid(result.value as Infer<TValidators[number]>);
      }
      return invalid([
        {
          path,
          message: message ?? `expected ${label}, received ${describeType(value)}`,
          code: ValidationCode.Union,
        },
      ]);
    },
  );
}

/** Validates a fixed-length array by position. */
export function tuple<const TValidators extends ReadonlyArray<Validator<unknown>>>(
  validators: TValidators,
  message?: string,
): Validator<InferTuple<TValidators>, InferTupleInput<TValidators>> {
  const label = `[${validators.map((validator) => validator.typeName).join(', ')}]`;

  return new Validator<InferTuple<TValidators>, InferTupleInput<TValidators>>(label, (value, path) => {
    if (!Array.isArray(value)) {
      return invalid([
        { path, message: message ?? `expected array, received ${describeType(value)}`, code: ValidationCode.Type },
      ]);
    }

    const items: ReadonlyArray<unknown> = value;
    if (items.length !== validators.length) {
      return invalid([
        {
          path,
          message: `expected exactly ${validators.length} item${validators.length === 1 ? '' : 's'}, received ${items.length}`,
          code: ValidationCode.Length,
        },
      ]);
    }

    const output: Array<unknown> = [];
    const issues: Array<ValidationIssue> = [];

    for (const [index, validator] of validators.entries()) {
      const result = validator.parseAt(items[index], [...path, index]);
      if (result.ok) output.push(result.value);
      else issues.push(...result.failure.issues);
    }

    return issues.length > 0 ? invalid(issues) : valid(output as InferTuple<TValidators>);
  });
}

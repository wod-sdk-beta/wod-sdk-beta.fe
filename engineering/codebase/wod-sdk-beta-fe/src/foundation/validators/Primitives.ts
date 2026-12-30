// Scalar validators. They are strict: nothing is coerced, so ask for that with `.transform()`.

import type { ExactNumber } from '../numbers';
import { isExactNumber } from '../numbers/ExactNumberRegistry';
import { ValidationCode, ValidationUnit } from './RuleCodes';
import { describeType, invalid, valid, type ValidatorParseResult } from './ValidationOutcome';
import { Validator } from './Validator';

/** Validates a `string`, with the string refinements. */
export class StringValidator extends Validator<string> {
  /**
   * Fails a blank string as `required` before any other rule of this validator.
   *
   * @remarks Returns a plain `StringValidator`: chain a subclass's own methods before it.
   */
  required(message?: string): StringValidator {
    return new StringValidator(this.typeName, (value, path) =>
      typeof value === 'string' && value.trim() === ''
        ? invalid([{ path, message: message ?? 'is required', code: ValidationCode.Required }])
        : this.parseAt(value, path),
    );
  }

  /** Requires at least `limit` characters, counted as `String.length` counts them. */
  min(limit: number, message?: string): this {
    return this.refine(
      (value) => value.length >= limit,
      message ?? `must be at least ${limit} character${limit === 1 ? '' : 's'}`,
      ValidationCode.Min,
      { min: limit, unit: ValidationUnit.Characters },
    );
  }

  /** Requires at most `limit` characters. */
  max(limit: number, message?: string): this {
    return this.refine(
      (value) => value.length <= limit,
      message ?? `must be at most ${limit} character${limit === 1 ? '' : 's'}`,
      ValidationCode.Max,
      { max: limit, unit: ValidationUnit.Characters },
    );
  }

  /** Requires exactly `exact` characters. */
  length(exact: number, message?: string): this {
    return this.refine(
      (value) => value.length === exact,
      message ?? `must be exactly ${exact} character${exact === 1 ? '' : 's'}`,
      ValidationCode.Length,
      { length: exact, unit: ValidationUnit.Characters },
    );
  }

  /** Requires a match of `regex`; `g` and `y` are dropped from a copy, as they would alternate the answer. */
  pattern(regex: RegExp, message?: string, code: string = ValidationCode.Pattern): this {
    const stateless = regex.global || regex.sticky ? new RegExp(regex.source, regex.flags.replace(/[gy]/g, '')) : regex;
    return this.refine((value) => stateless.test(value), message ?? `must match ${String(stateless)}`, code, {
      pattern: stateless.source,
    });
  }
}

/** Validates a finite `number`, with the numeric refinements. */
export class NumberValidator extends Validator<number> {
  /** Requires a value greater than or equal to `limit`. */
  min(limit: number, message?: string): this {
    return this.refine((value) => value >= limit, message ?? `must be at least ${limit}`, ValidationCode.Min, {
      min: limit,
    });
  }

  /** Requires a value less than or equal to `limit`. */
  max(limit: number, message?: string): this {
    return this.refine((value) => value <= limit, message ?? `must be at most ${limit}`, ValidationCode.Max, {
      max: limit,
    });
  }

  /** Requires a whole number — rejects any fractional part. */
  integer(message?: string): this {
    return this.refine(Number.isInteger, message ?? 'must be a whole number', ValidationCode.Integer);
  }
}

/** Validates a real `Date`, with the time refinements. */
export class DateValidator extends Validator<Date> {
  /** Requires an instant at or after `limit`. */
  min(limit: Date, message?: string): this {
    return this.refine(
      (value) => value.getTime() >= limit.getTime(),
      message ?? `must be on or after ${limit.toISOString()}`,
      ValidationCode.Min,
      { min: limit.toISOString(), unit: ValidationUnit.Instant },
    );
  }

  /** Requires an instant at or before `limit`. */
  max(limit: Date, message?: string): this {
    return this.refine(
      (value) => value.getTime() <= limit.getTime(),
      message ?? `must be on or before ${limit.toISOString()}`,
      ValidationCode.Max,
      { max: limit.toISOString(), unit: ValidationUnit.Instant },
    );
  }
}

/** Accepts any `string`. */
export function string(message?: string): StringValidator {
  return new StringValidator('string', (value, path) =>
    typeof value === 'string'
      ? valid(value)
      : invalid([
          { path, message: message ?? `expected string, received ${describeType(value)}`, code: ValidationCode.Type },
        ]),
  );
}

/** Accepts a finite `number`; `NaN` and the infinities fail. */
export function number(message?: string): NumberValidator {
  return new NumberValidator('number', (value, path) =>
    typeof value === 'number' && Number.isFinite(value)
      ? valid(value)
      : invalid([
          { path, message: message ?? `expected number, received ${describeType(value)}`, code: ValidationCode.Type },
        ]),
  );
}

/** Validates an `ExactNumber`, comparing operands without a native number. */
export class ExactNumberValidator extends Validator<ExactNumber> {
  /** Requires a value of at least `limit`. */
  min(limit: ExactNumber, message?: string): this {
    return this.refine(
      (value) => {
        const compared = value.compare(limit);
        return compared.ok && compared.value >= 0;
      },
      message ?? `must be at least ${String(limit)}`,
      ValidationCode.Min,
      { min: limit },
    );
  }

  /** Requires a value of at most `limit`. */
  max(limit: ExactNumber, message?: string): this {
    return this.refine(
      (value) => {
        const compared = value.compare(limit);
        return compared.ok && compared.value <= 0;
      },
      message ?? `must be at most ${String(limit)}`,
      ValidationCode.Max,
      { max: limit },
    );
  }

  /** Requires a whole number. */
  integer(message?: string): this {
    return this.refine((value) => value.isInteger(), message ?? 'must be a whole number', ValidationCode.Integer);
  }
}

/** Accepts an `ExactNumber`; a string or a native number needs an explicit conversion first. */
export function exactNumber(message?: string): ExactNumberValidator {
  return new ExactNumberValidator('ExactNumber', (value, path) =>
    isExactNumber(value)
      ? valid(value)
      : invalid([
          {
            path,
            message: message ?? `expected ExactNumber, received ${describeType(value)}`,
            code: ValidationCode.Type,
          },
        ]),
  );
}

/** Accepts `true` or `false`, never their string forms. */
export function boolean(message?: string): Validator<boolean> {
  return new Validator<boolean>('boolean', (value, path) =>
    typeof value === 'boolean'
      ? valid(value)
      : invalid([
          { path, message: message ?? `expected boolean, received ${describeType(value)}`, code: ValidationCode.Type },
        ]),
  );
}

/** Accepts a `Date` with a real time value; `isoDate()` takes strings. */
export function date(message?: string): DateValidator {
  return new DateValidator('Date', (value, path) =>
    value instanceof Date && !Number.isNaN(value.getTime())
      ? valid(value)
      : invalid([
          { path, message: message ?? `expected Date, received ${describeType(value)}`, code: ValidationCode.Type },
        ]),
  );
}

/** Accepts `expected` alone, by `===`; the output narrows to its type. */
export function literal<const TValue extends string | number | boolean | null>(
  expected: TValue,
  message?: string,
): Validator<TValue> {
  const label = expected === null ? 'null' : JSON.stringify(expected);
  return new Validator<TValue>(`literal ${label}`, (value, path) =>
    value === expected
      ? valid(expected)
      : invalid([{ path, message: message ?? `must be ${label}`, code: ValidationCode.Literal }]),
  );
}

/** Accepts a member of `values`, by `===`; the output narrows to their union. */
export function oneOf<const TValues extends ReadonlyArray<string | number | boolean>>(
  values: TValues,
  message?: string,
): Validator<TValues[number]> {
  const label = values.map((value) => String(value)).join(', ');
  return new Validator<TValues[number]>(`one of [${label}]`, (value, path): ValidatorParseResult<TValues[number]> =>
    (values as ReadonlyArray<unknown>).includes(value)
      ? valid(value as TValues[number])
      : invalid([{ path, message: message ?? `must be one of: ${label}`, code: ValidationCode.OneOf }]),
  );
}

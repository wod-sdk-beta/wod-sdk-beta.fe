import { formatIssuePath, type ValidationIssue } from './ValidationOutcome';
import type { Validator } from './Validator';

/** Builds the one-line summary of an uncaught `ValidationError`. */
function summarize(issues: ReadonlyArray<ValidationIssue>): string {
  const first = issues.at(0);
  if (!first) return 'Validation failed';

  const where = formatIssuePath(first.path);
  const head = where === '' ? first.message : `${where} — ${first.message}`;
  const rest = issues.length - 1;
  return rest > 0 ? `Validation failed: ${head} (+${rest} more)` : `Validation failed: ${head}`;
}

/** The error `assertValid` throws, carrying every issue. */
export class ValidationError extends Error {
  /** Every issue, in traversal order. */
  readonly issues: ReadonlyArray<ValidationIssue>;

  /** Wraps the issues; `message` replaces the generated summary. */
  constructor(issues: ReadonlyArray<ValidationIssue>, message?: string) {
    super(message ?? summarize(issues));
    this.name = 'ValidationError';
    this.issues = issues;
    // Keeps `instanceof` working if this file is downleveled below ES2015.
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

/** Returns the parsed value or throws `ValidationError`; for boot config and fixtures, not forms. */
export function assertValid<TOutput>(validator: Validator<TOutput>, value: unknown): TOutput {
  const result = validator.validate(value);
  if (result.ok) return result.value;
  throw new ValidationError(result.failure.issues);
}

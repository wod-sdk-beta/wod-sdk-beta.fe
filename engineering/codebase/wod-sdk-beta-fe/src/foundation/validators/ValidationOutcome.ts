import type { ValidatorParseResult } from './models/ValidatorParseResult';

import { AppErrorFactory, ResultExtensions } from '../results';

// The result and issue vocabulary. A message names the received type, never the value: it may be a secret.

/** Defines one segment of an issue path: an object key or an array index. */
export type PathSegmentKey = string | number;

/** Defines one reason a value was rejected, at the spot it failed. */
export interface ValidationIssue {
  /** The location from the validated root, such as `['items', 0, 'name']`; empty at the root. */
  readonly path: ReadonlyArray<PathSegmentKey>;

  /** The explanation to display, without the rejected value. */
  readonly message: string;

  /** The machine tag of the failed rule, usually a `ValidationCode`. */
  readonly code?: string;

  /** The rule's operands for a message catalogue, never the rejected value. */
  readonly params?: Readonly<Record<string, unknown>>;
}
export type { ValidationFailure } from './models/ValidationFailure';
export type { ValidatorParseResult } from './models/ValidatorParseResult';

/** Builds a success with the parsed output. */
export function valid<T>(value: T): ValidatorParseResult<T> {
  return ResultExtensions.ok(value);
}

/** Builds a display-safe failure that keeps every issue. */
export function invalid<T>(issues: ReadonlyArray<ValidationIssue>): ValidatorParseResult<T> {
  return ResultExtensions.fail({ ...AppErrorFactory.validation(), issues });
}

/** Names a value's type for a message; `NaN` is `NaN`, and a trapped proxy never throws. */
export function describeType(value: unknown): string {
  if (value === null) return 'null';

  const kind = typeof value;
  if (kind !== 'object') {
    return kind === 'number' && Number.isNaN(value) ? 'NaN' : kind;
  }

  try {
    if (Array.isArray(value)) return 'array';
    if (value instanceof Date) return 'Date';
  } catch {
    // A trapped prototype read: use the generic label.
  }
  return 'object';
}

/** Renders a path as `items[0].name`; the root renders as `''`. */
export function formatIssuePath(path: ReadonlyArray<PathSegmentKey>): string {
  let rendered = '';
  for (const segment of path) {
    if (typeof segment === 'number') rendered += `[${segment}]`;
    else if (rendered === '') rendered = segment;
    else rendered += `.${segment}`;
  }
  return rendered;
}

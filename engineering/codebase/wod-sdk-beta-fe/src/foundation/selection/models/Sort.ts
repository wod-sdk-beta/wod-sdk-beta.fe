// The multi-field sort model: absent values last in both directions, and a click cycles asc, desc, none.

import { ExactNumber } from '../../numbers';
import type { Temporal } from 'temporal-polyfill';

import { compareStrings } from '../../i18n/Compare';
import { isNullish, readField, type FieldAccessors, type LocaleOptions } from './Field';

/** The Temporal types `compareValues` orders by value. */
export type TemporalValue =
  Temporal.PlainDate | Temporal.PlainTime | Temporal.PlainDateTime | Temporal.ZonedDateTime | Temporal.Instant;

/** The `Symbol.toStringTag` of each Temporal type in {@link TemporalValue}. */
const TemporalTags: ReadonlySet<string> = new Set([
  'Temporal.PlainDate',
  'Temporal.PlainTime',
  'Temporal.PlainDateTime',
  'Temporal.ZonedDateTime',
  'Temporal.Instant',
]);

/** Reports a Temporal value by `Symbol.toStringTag`, so no polyfill value is needed. */
export function isTemporalValue(value: unknown): value is TemporalValue {
  if (typeof value !== 'object' || value === null) return false;
  const tag = (value as { readonly [Symbol.toStringTag]?: unknown })[Symbol.toStringTag];
  return typeof tag === 'string' && TemporalTags.has(tag);
}

/** Defines the ordering applied to a sorted field. */
export const SortDirection = {
  /** Refers to ascending order — smallest/earliest/`false` first. */
  Asc: 'asc',
  /** Refers to descending order — largest/latest/`true` first. */
  Desc: 'desc',
} as const;

export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

/** Represents one field of an ordering. A list of these is the whole sort state; array order is precedence. */
export interface SortDescriptor<TField extends string = string> {
  /** The field name, resolved through the accessor registry or read as a plain property. */
  readonly field: TField;
  /** The direction applied to this field. */
  readonly direction: SortDirection;
}

/** Options accepted by {@link toggleSort}. */
export interface ToggleSortOptions {
  /** Whether a new field joins the ordering, or replaces it, the default. */
  readonly isMultiple?: boolean;
}

/**
 * Compares two present values in ascending order: numbers, booleans, Temporal, `Date`, strings, else text.
 * @remarks Leave absent values to {@link applySort}, which puts them last in both directions.
 */
export function compareValues(a: unknown, b: unknown, options: LocaleOptions = {}): number {
  if (Object.is(a, b)) return 0;
  if (ExactNumber.isExactNumber(a) && ExactNumber.isExactNumber(b)) {
    const comparison = a.compare(b);
    if (comparison.ok) return comparison.value;
    throw new TypeError('Exact numeric values could not be compared');
  }
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  // Told apart by `Symbol.toStringTag`, so a native or second-copy Temporal sorts the same.
  if (isTemporalValue(a) && isTemporalValue(b) && a[Symbol.toStringTag] === b[Symbol.toStringTag]) {
    const temporal = a.constructor as unknown as { compare?: (x: unknown, y: unknown) => number };
    if (typeof temporal.compare === 'function') return temporal.compare(a, b);
  }
  // A `Date` compares by time, never by its locale text.
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'string' && typeof b === 'string') return compareStrings(a, b, options.locale);
  return compareStrings(String(a), String(b), options.locale);
}

/** The direction currently applied to a field, or `null` when the field is unsorted. */
export function sortDirectionFor<TField extends string>(
  descriptors: ReadonlyArray<SortDescriptor<TField>>,
  field: TField,
): SortDirection | null {
  return descriptors.find((descriptor) => descriptor.field === field)?.direction ?? null;
}

/** Returns a field's 0-based precedence in the ordering, or `-1` when unsorted. */
export function sortIndexFor<TField extends string>(
  descriptors: ReadonlyArray<SortDescriptor<TField>>,
  field: TField,
): number {
  return descriptors.findIndex((descriptor) => descriptor.field === field);
}

/**
 * Advances one field through asc, desc, none and returns the next descriptor list.
 * @remarks Single-field replaces the ordering; with `isMultiple` the field keeps its place.
 */
export function toggleSort<TField extends string>(
  descriptors: ReadonlyArray<SortDescriptor<TField>>,
  field: TField,
  options: ToggleSortOptions = {},
): ReadonlyArray<SortDescriptor<TField>> {
  const current = sortDirectionFor(descriptors, field);
  const isMultiple = options.isMultiple ?? false;

  if (!isMultiple) {
    if (current === SortDirection.Asc) return [{ field, direction: SortDirection.Desc }];
    if (current === SortDirection.Desc) return [];
    return [{ field, direction: SortDirection.Asc }];
  }

  if (current === null) return [...descriptors, { field, direction: SortDirection.Asc }];
  if (current === SortDirection.Desc) {
    return descriptors.filter((descriptor) => descriptor.field !== field);
  }
  return descriptors.map((descriptor) =>
    descriptor.field === field ? { field, direction: SortDirection.Desc } : descriptor,
  );
}

/** Builds the comparator of an ordering, for a surface that sorts with its own machinery. */
export function sortComparator<T, TField extends string = string>(
  descriptors: ReadonlyArray<SortDescriptor<TField>>,
  accessors?: FieldAccessors<T, TField>,
  options: LocaleOptions = {},
): (a: T, b: T) => number {
  return (a, b) => {
    for (const descriptor of descriptors) {
      const left = readField(a, descriptor.field, accessors);
      const right = readField(b, descriptor.field, accessors);

      const isLeftNullish = isNullish(left);
      const isRightNullish = isNullish(right);
      if (isLeftNullish || isRightNullish) {
        if (isLeftNullish && isRightNullish) continue;
        return isLeftNullish ? 1 : -1;
      }

      const result = compareValues(left, right, options);
      if (result !== 0) return descriptor.direction === SortDirection.Desc ? -result : result;
    }
    return 0;
  };
}

/** Sorts a copy by an ordering, stably, returning the input itself when there is nothing to order. */
export function applySort<T, TField extends string = string>(
  items: ReadonlyArray<T>,
  descriptors: ReadonlyArray<SortDescriptor<TField>>,
  accessors?: FieldAccessors<T, TField>,
  options: LocaleOptions = {},
): ReadonlyArray<T> {
  if (descriptors.length === 0) return items;
  return [...items].sort(sortComparator(descriptors, accessors, options));
}

// A closed set of filter operators, AND-ed together; it is deliberately not a query language.

import { ExactNumber } from '../../numbers';

import { isNullish, readField, toText, type FieldAccessors, type LocaleOptions } from './Field';
import { compareValues, isTemporalValue } from './Sort';

/** Defines the closed set of comparisons a filter may express. */
export const FilterOperator = {
  /** Refers to exact equality — case-folded for strings, no cross-type coercion. */
  Equals: 'equals',
  /** Refers to a substring match on the value's text form. */
  Contains: 'contains',
  /** Refers to a prefix match on the value's text form. */
  StartsWith: 'startsWith',
  /** Refers to a strictly-greater-than comparison. */
  GreaterThan: 'gt',
  /** Refers to a strictly-less-than comparison. */
  LessThan: 'lt',
  /** Refers to an inclusive range check between two bounds. */
  Between: 'between',
  /** Refers to membership in a fixed list of values. */
  In: 'in',
} as const;

export type FilterOperator = (typeof FilterOperator)[keyof typeof FilterOperator];

/** The fields every filter carries, whatever its operator. */
interface FilterBase<TField extends string> {
  /** The field name, resolved through the accessor registry or read as a plain property. */
  readonly field: TField;
  /** The case sensitivity of string comparison. Defaults to `false` — text operators fold case. */
  readonly isCaseSensitive?: boolean;
}

/** Represents a filter whose operator takes a single comparison value. */
export interface ValueFilter<TField extends string = string> extends FilterBase<TField> {
  /** The comparison applied to the field. */
  readonly op: Exclude<FilterOperator, typeof FilterOperator.Between | typeof FilterOperator.In>;
  /** The value compared against the field. */
  readonly value: unknown;
}

/** Represents an inclusive range filter. Bounds may be given in either order. */
export interface BetweenFilter<TField extends string = string> extends FilterBase<TField> {
  /** The comparison applied to the field. */
  readonly op: typeof FilterOperator.Between;
  /** The inclusive `[low, high]` bounds — normalised when reversed. */
  readonly value: readonly [unknown, unknown];
}

/** Represents a membership filter over a fixed candidate list. */
export interface InFilter<TField extends string = string> extends FilterBase<TField> {
  /** The comparison applied to the field. */
  readonly op: typeof FilterOperator.In;
  /** The candidate values; the field matches when it equals any of them. */
  readonly value: ReadonlyArray<unknown>;
}

/** One filter clause, typed so each operator takes its own value shape. */
export type FilterDescriptor<TField extends string = string> =
  ValueFilter<TField> | BetweenFilter<TField> | InFilter<TField>;

/** Reports whether a value is a date-like instance, which compares by value rather than identity. */
function isDateLike(value: unknown): boolean {
  return value instanceof Date || isTemporalValue(value);
}

/** Folds a value to its comparable text form, lower-casing unless the filter asked for case sensitivity. */
function foldText(value: unknown, isCaseSensitive: boolean, locale?: string): string {
  const text = toText(value);
  return isCaseSensitive ? text : text.toLocaleLowerCase(locale);
}

/** The equality behind `equals` and `in` — case-folded for strings, by value for dates, else identity. */
function valuesEqual(a: unknown, b: unknown, isCaseSensitive: boolean, locale: string | undefined): boolean {
  if (isNullish(a) || isNullish(b)) return isNullish(a) && isNullish(b);
  if (typeof a === 'string' && typeof b === 'string') {
    return foldText(a, isCaseSensitive, locale) === foldText(b, isCaseSensitive, locale);
  }
  if (a === b) return true;
  if (ExactNumber.isExactNumber(a) && ExactNumber.isExactNumber(b)) return compareValues(a, b, { locale }) === 0;
  if (isDateLike(a) && isDateLike(b)) return compareValues(a, b, { locale }) === 0;
  return false;
}

/** Reports whether one item satisfies one clause, as for an optimistic insert. */
export function matchesFilter<T, TField extends string = string>(
  item: T,
  filter: FilterDescriptor<TField>,
  accessors?: FieldAccessors<T, TField>,
  options: LocaleOptions = {},
): boolean {
  const locale = options.locale;
  const isCaseSensitive = filter.isCaseSensitive ?? false;
  const fieldValue = readField(item, filter.field, accessors);

  switch (filter.op) {
    case FilterOperator.Equals:
      return valuesEqual(fieldValue, filter.value, isCaseSensitive, locale);

    case FilterOperator.In:
      return filter.value.some((candidate) => valuesEqual(fieldValue, candidate, isCaseSensitive, locale));

    case FilterOperator.Contains: {
      if (isNullish(fieldValue) || isNullish(filter.value)) return false;
      return foldText(fieldValue, isCaseSensitive, locale).includes(foldText(filter.value, isCaseSensitive, locale));
    }

    case FilterOperator.StartsWith: {
      if (isNullish(fieldValue) || isNullish(filter.value)) return false;
      return foldText(fieldValue, isCaseSensitive, locale).startsWith(foldText(filter.value, isCaseSensitive, locale));
    }

    case FilterOperator.GreaterThan: {
      if (isNullish(fieldValue) || isNullish(filter.value)) return false;
      return compareValues(fieldValue, filter.value, { locale }) > 0;
    }

    case FilterOperator.LessThan: {
      if (isNullish(fieldValue) || isNullish(filter.value)) return false;
      return compareValues(fieldValue, filter.value, { locale }) < 0;
    }

    case FilterOperator.Between: {
      const [first, second] = filter.value;
      if (isNullish(fieldValue) || isNullish(first) || isNullish(second)) return false;
      // Reversed bounds are swapped rather than matching nothing.
      const isReversed = compareValues(first, second, { locale }) > 0;
      const low = isReversed ? second : first;
      const high = isReversed ? first : second;
      return compareValues(fieldValue, low, { locale }) >= 0 && compareValues(fieldValue, high, { locale }) <= 0;
    }
  }

  return false;
}

/** Builds the AND-ed predicate of a filter list, for rows tested as they arrive. */
export function filterPredicate<T, TField extends string = string>(
  filters: ReadonlyArray<FilterDescriptor<TField>>,
  accessors?: FieldAccessors<T, TField>,
  options: LocaleOptions = {},
): (item: T) => boolean {
  return (item) => filters.every((filter) => matchesFilter(item, filter, accessors, options));
}

/** Keeps the items matching every filter, returning the input itself when there are none. */
export function applyFilters<T, TField extends string = string>(
  items: ReadonlyArray<T>,
  filters: ReadonlyArray<FilterDescriptor<TField>>,
  accessors?: FieldAccessors<T, TField>,
  options: LocaleOptions = {},
): ReadonlyArray<T> {
  if (filters.length === 0) return items;
  return items.filter(filterPredicate(filters, accessors, options));
}

// Field reading shared by sort and filter: a registered accessor, else the plain property.

/** Represents the value extraction for one field of an item — the unit a comparator or predicate reads. */
export type FieldAccessor<T> = (item: T) => unknown;

/** Accessors by field name; a field without one is read as a property. */
export type FieldAccessors<T, TField extends string = string> = Partial<Readonly<Record<TField, FieldAccessor<T>>>>;

/** Reads one field by its accessor or property, `undefined` for a non-object item with none. */
export function readField<T, TField extends string>(
  item: T,
  field: TField,
  accessors?: FieldAccessors<T, TField>,
): unknown {
  const accessor: FieldAccessor<T> | undefined =
    accessors && Object.hasOwn(accessors, field) ? accessors[field] : undefined;
  if (accessor) return accessor(item);
  if (typeof item === 'object' && item !== null) {
    return (item as Record<string, unknown>)[field];
  }
  return undefined;
}

/** Reports `null`, `undefined`, `NaN` or an invalid date, which sort last and keep the comparator transitive. */
export function isNullish(value: unknown): boolean {
  if (value instanceof Date) return Number.isNaN(value.getTime());
  return value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value));
}

/** Represents the locale seam shared by the sort and filter entry points. Omit to use the host default. */
export interface LocaleOptions {
  /** The BCP 47 locale driving string collation (sort) and case folding (filter). Defaults to the host locale. */
  readonly locale?: string;
}

/** Coerces a value to text without throwing on a symbol. */
export function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'symbol') return value.toString();
  return String(value);
}

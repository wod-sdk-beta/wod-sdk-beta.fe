import { intlOptionsKey, memoIntl } from './IntlCache';

/** Returns a cached `Intl.Collator`, numeric by default so `item 2` sorts before `item 10`. */
export function createCollator(locale?: string, options?: Intl.CollatorOptions): Intl.Collator {
  const resolved = { numeric: true, sensitivity: 'variant' as const, ...options };
  const key = `c|${locale ?? ''}|${intlOptionsKey(resolved)}`;
  return memoIntl(key, () => new Intl.Collator(locale, resolved));
}

/** The default collator of each locale, so a sort builds no cache key per comparison. */
const DefaultCollators = new Map<string, Intl.Collator>();

/** Compares two strings by locale and number, the default text order of sorting and filtering. */
export function compareStrings(a: string, b: string, locale?: string): number {
  const key = locale ?? '';
  let collator = DefaultCollators.get(key);
  if (!collator) {
    collator = createCollator(locale);
    DefaultCollators.set(key, collator);
  }
  return collator.compare(a, b);
}

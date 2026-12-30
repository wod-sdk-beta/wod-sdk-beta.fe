import { describe, expect, it, vi } from 'vitest';
import { compareStrings } from '@src/foundation/i18n';

describe('compareStrings', () => {
  /* The one cached, numeric-aware collator — the reason no sibling slice ships a comparator. */
  it('orders embedded numbers numerically, not lexically', () => {
    expect(['item10', 'item2'].sort(compareStrings)).toEqual(['item2', 'item10']);
  });

  it('keeps one collator per locale and reads it without rebuilding its cache key', () => {
    expect(compareStrings('ö', 'z', 'sv')).toBeGreaterThan(0);
    expect(compareStrings('ö', 'z', 'de')).toBeLessThan(0);
    const stringify = vi.spyOn(JSON, 'stringify');
    const orders = [compareStrings('ö', 'z', 'sv'), compareStrings('ö', 'z', 'de')].map(Math.sign);
    const rebuilt = stringify.mock.calls.length;
    stringify.mockRestore();
    expect(orders).toEqual([1, -1]);
    expect(rebuilt).toBe(0);
  });
});

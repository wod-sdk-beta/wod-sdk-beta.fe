import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { Temporal } from 'temporal-polyfill';
import { useSort } from '@src/foundation/selection/hooks/UseSort';
import { applyFilters } from '@src/foundation/selection/models/Filter';
import { applySort, compareValues, SortDirection, type SortDescriptor } from '@src/foundation/selection/models/Sort';

describe('useSort uncontrolled', () => {
  it('starts unsorted and cycles one field through asc, desc and none', () => {
    const onSortChange = vi.fn();
    const controls = useSort<'name' | 'age'>({ onSortChange });
    expect(controls.descriptors.value).toEqual([]);
    expect(controls.directionFor('name')).toBeNull();
    expect(controls.indexFor('name')).toBe(-1);

    controls.toggle('name');
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
    controls.toggle('name');
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    controls.toggle('name');
    expect(controls.descriptors.value).toEqual([]);
    expect(onSortChange).toHaveBeenCalledTimes(3);
    expect(onSortChange).toHaveBeenLastCalledWith([]);
  });

  it('replaces the ordering with a newly clicked field unless isMultiple is set', () => {
    const controls = useSort<'name' | 'age'>();
    controls.toggle('name');
    controls.toggle('age');
    expect(controls.descriptors.value).toEqual([{ field: 'age', direction: 'asc' }]);
  });

  it('keeps precedence in click order when isMultiple is set, and follows a reactive flag', () => {
    const isMultiple = ref(true);
    const controls = useSort<'name' | 'age'>({ isMultiple });
    controls.toggle('name');
    controls.toggle('age');
    controls.toggle('name');
    expect(controls.descriptors.value).toEqual([
      { field: 'name', direction: 'desc' },
      { field: 'age', direction: 'asc' },
    ]);
    expect(controls.indexFor('age')).toBe(1);

    isMultiple.value = false;
    controls.toggle('age');
    expect(controls.descriptors.value).toEqual([{ field: 'age', direction: 'desc' }]);
  });

  it('seeds from defaultSort, then setSort and clear overwrite it', () => {
    const onSortChange = vi.fn();
    const defaultSort: ReadonlyArray<SortDescriptor<'name'>> = [{ field: 'name', direction: 'desc' }];
    const controls = useSort<'name'>({ defaultSort, onSortChange });
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    controls.setSort([{ field: 'name', direction: 'asc' }]);
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
    controls.clear();
    expect(controls.descriptors.value).toEqual([]);
    expect(onSortChange).toHaveBeenCalledTimes(2);
  });

  it('does not report a clear when nothing is sorted', () => {
    const onSortChange = vi.fn();
    useSort({ onSortChange }).clear();
    expect(onSortChange).not.toHaveBeenCalled();
  });
});

describe('useSort controlled', () => {
  it('stores nothing: it reports the next ordering and shows only what the owner passes', () => {
    const owned = ref<ReadonlyArray<SortDescriptor<'name'>> | undefined>([]);
    const onSortChange = vi.fn();
    const controls = useSort<'name'>({ sort: owned, onSortChange });
    controls.toggle('name');
    expect(onSortChange).toHaveBeenCalledWith([{ field: 'name', direction: 'asc' }]);
    expect(controls.descriptors.value).toEqual([]);
    owned.value = [{ field: 'name', direction: 'asc' }];
    expect(controls.indexFor('name')).toBe(0);
  });

  it('returns to the default ordering when the owner clears its value', () => {
    const owned = ref<ReadonlyArray<SortDescriptor<'name'>> | undefined>([{ field: 'name', direction: 'desc' }]);
    const controls = useSort<'name'>({ sort: owned, defaultSort: [{ field: 'name', direction: 'asc' }] });
    expect(controls.directionFor('name')).toBe(SortDirection.Desc);
    owned.value = undefined;
    expect(controls.directionFor('name')).toBe(SortDirection.Asc);
  });
});

describe('sorting Temporal values', () => {
  // Guard: green before and after the move to type-only imports; the value is read by its toStringTag.
  it('sorts polyfill PlainDate and Instant values', () => {
    const dates = [
      { id: 'c', at: Temporal.PlainDate.from('2026-03-01') },
      { id: 'a', at: Temporal.PlainDate.from('2025-12-31') },
      { id: 'b', at: Temporal.PlainDate.from('2026-01-15') },
    ];
    const byDate = applySort(dates, [{ field: 'at', direction: 'asc' }]);
    expect(byDate.map((row) => row.id)).toEqual(['a', 'b', 'c']);
    expect(applySort(dates, [{ field: 'at', direction: 'desc' }]).map((row) => row.id)).toEqual(['c', 'b', 'a']);

    const instants = [
      { id: 'late', at: Temporal.Instant.from('2026-06-01T10:00:00Z') },
      { id: 'early', at: Temporal.Instant.from('2026-06-01T08:00:00Z') },
    ];
    expect(applySort(instants, [{ field: 'at', direction: 'asc' }]).map((row) => row.id)).toEqual(['early', 'late']);

    const zoned = Temporal.ZonedDateTime.from('2026-06-01T12:00[Europe/Paris]');
    expect(compareValues(zoned, Temporal.ZonedDateTime.from('2026-06-01T12:00[UTC]'))).toBeLessThan(0);
    expect(compareValues(Temporal.PlainTime.from('09:00'), Temporal.PlainTime.from('08:00'))).toBeGreaterThan(0);
    expect(
      compareValues(Temporal.PlainDateTime.from('2026-06-01T08:00'), Temporal.PlainDateTime.from('2026-06-01T09:00')),
    ).toBeLessThan(0);
  });

  // Guard (MIGRATION): another copy of the polyfill ships its own classes, so the tag matches and `instanceof` would
  // not. A class with the tag and its own `compare` stands in for it; its text is the same for every value, so only an
  // ordering by value can put the rows right.
  it('sorts a Temporal value from another polyfill copy by value', () => {
    class OtherCopyPlainDate {
      constructor(readonly day: number) {}
      get [Symbol.toStringTag](): string {
        return 'Temporal.PlainDate';
      }
      static compare(a: OtherCopyPlainDate, b: OtherCopyPlainDate): number {
        return a.day - b.day;
      }
      toString(): string {
        return 'same';
      }
    }
    const rows = [
      { id: 'c', at: new OtherCopyPlainDate(30) },
      { id: 'a', at: new OtherCopyPlainDate(2) },
      { id: 'b', at: new OtherCopyPlainDate(15) },
    ];
    expect(applySort(rows, [{ field: 'at', direction: 'asc' }]).map((row) => row.id)).toEqual(['a', 'b', 'c']);
    expect(applySort(rows, [{ field: 'at', direction: 'desc' }]).map((row) => row.id)).toEqual(['c', 'b', 'a']);
  });

  // A plain object that only wears the Temporal tag has no `compare` to call: it orders as text and never throws.
  it('sorts a tag-only Temporal-looking object as text without throwing', () => {
    const tagged = (text: string): object => ({ [Symbol.toStringTag]: 'Temporal.PlainDate', toString: () => text });
    expect(() => compareValues(tagged('b'), tagged('a'))).not.toThrow();
    expect(compareValues(tagged('a'), tagged('b'))).toBeLessThan(0);
    expect(compareValues(tagged('b'), tagged('a'))).toBeGreaterThan(0);
    const rows = [
      { id: 'c', at: tagged('c') },
      { id: 'a', at: tagged('a') },
      { id: 'b', at: tagged('b') },
    ];
    expect(applySort(rows, [{ field: 'at', direction: 'asc' }]).map((row) => row.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('sorting and filtering edge values', () => {
  it('sorts an invalid date last, as any absent value', () => {
    const rows = [
      { id: 'broken', at: new Date(Number.NaN) },
      { id: 'late', at: new Date(2_000) },
      { id: 'gone', at: new Date(Number.NaN) },
      { id: 'early', at: new Date(1_000) },
    ];
    const order = (direction: 'asc' | 'desc') => applySort(rows, [{ field: 'at', direction }], {}).map(({ id }) => id);
    expect(order('asc')).toEqual(['early', 'late', 'broken', 'gone']);
    expect(order('desc')).toEqual(['late', 'early', 'broken', 'gone']);
  });

  it('finds a zero whichever its sign', () => {
    const rows = [{ change: 0 }, { change: -0 }, { change: 1 }];
    expect(applyFilters(rows, [{ field: 'change', op: 'equals', value: 0 }], {})).toHaveLength(2);
    expect(applyFilters(rows, [{ field: 'change', op: 'in', value: [-0] }], {})).toHaveLength(2);
  });
});

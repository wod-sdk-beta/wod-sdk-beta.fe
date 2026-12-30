import { describe, expect, it } from 'vitest';
import { effectScope, shallowRef } from 'vue';
import type { PickerOption } from '@src/presentation/forms/PickerOption';
import { useOptionRegistry, type OptionRegistrySource } from '@src/presentation/forms/UseOptionRegistry';

const registryOf = (source: Partial<OptionRegistrySource> = {}) =>
  effectScope().run(() => useOptionRegistry({ options: undefined, ...source }))!;

const labels = (options: ReadonlyArray<PickerOption>) => options.map((option) => option.label);

describe('useOptionRegistry', () => {
  it('lists the options, replaced by the mounted row of their value, then the other rows', () => {
    const registry = registryOf({
      options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
    });
    const row = Symbol('row');
    registry.registerItem(row, { value: 'b', label: 'Row B' });
    registry.registerItem(Symbol('other'), { value: 'c', label: 'Row C' });
    expect(labels(registry.items.value)).toEqual(['A', 'Row B', 'Row C']);
    registry.unregisterItem(row);
    expect(labels(registry.items.value)).toEqual(['A', 'B', 'Row C']);
  });

  it('follows a row that changes its option', () => {
    const registry = registryOf();
    const row = Symbol('row');
    registry.registerItem(row, { value: 'a', label: 'A' });
    registry.registerItem(row, { value: 'b', label: 'B' });
    expect(labels(registry.items.value)).toEqual(['B']);
  });

  it('keeps one entry for a value two rows carry, as an opening panel does for a moment', () => {
    const registry = registryOf();
    registry.registerItem(Symbol('closed'), { value: 'a', label: 'A' });
    registry.registerItem(Symbol('open'), { value: 'a', label: 'A' });
    expect(registry.items.value).toHaveLength(1);
  });

  it('labels a value after its row or its option left', () => {
    const options = shallowRef<ReadonlyArray<PickerOption>>([{ value: 'a', label: 'A' }]);
    const registry = registryOf({ options });
    const row = Symbol('row');
    registry.registerItem(row, { value: 'b', label: 'B' });
    registry.unregisterItem(row);
    options.value = [];
    expect(registry.labelOf('a')).toBe('A');
    expect(registry.labelOf('b')).toBe('B');
    expect(registry.labelOf('c')).toBeUndefined();
    expect(registry.isListed('a')).toBe(false);
  });

  it('finds an equal object value through the comparer', () => {
    const registry = registryOf({
      options: [{ value: { id: 1 }, label: 'One' }],
      isEqual: () => (left, right) => (left as { id: number }).id === (right as { id: number }).id,
    });
    expect(registry.labelOf({ id: 1 })).toBe('One');
    expect(registry.isListed({ id: 1 })).toBe(true);
    expect(registry.labelOf({ id: 2 })).toBeUndefined();
  });
});

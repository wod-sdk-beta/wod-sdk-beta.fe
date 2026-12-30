import { ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { useSelection } from '@src/foundation/selection/hooks/UseSelection';
import { SelectionMode, SelectionStatus } from '@src/foundation/selection/models/Selection';

const Rows = ['a', 'b', 'c', 'd', 'e'];

describe('useSelection uncontrolled', () => {
  it('starts empty, seeds from defaultSelectedKeys and reports every change', () => {
    const onSelectionChange = vi.fn();
    const empty = useSelection<string>();
    expect(empty.keys.value).toEqual([]);
    expect(empty.count.value).toBe(0);
    expect(empty.mode.value).toBe(SelectionMode.Multiple);

    const seeded = useSelection<string>({ defaultSelectedKeys: ['a'], onSelectionChange });
    expect(seeded.isSelected('a')).toBe(true);
    seeded.toggle('b');
    seeded.toggle('a');
    expect(seeded.keys.value).toEqual(['b']);
    expect(onSelectionChange.mock.calls).toEqual([[['a', 'b']], [['b']]]);
  });

  it('fires nothing for an inert op', () => {
    const onSelectionChange = vi.fn();
    const controls = useSelection<string>({ defaultSelectedKeys: ['a'], onSelectionChange });
    controls.deselect('z');
    controls.selectAll([]);
    controls.toggleAll([]);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('reports nothing when only the anchor moves, and still extends from it', () => {
    const onSelectionChange = vi.fn();
    const controls = useSelection<string>({ defaultSelectedKeys: ['a', 'c'], onSelectionChange });
    controls.select('c');
    expect(onSelectionChange).not.toHaveBeenCalled();
    controls.extend('e', Rows);
    expect(onSelectionChange.mock.calls).toEqual([[['a', 'c', 'd', 'e']]]);
  });

  it('applies the mode to the state: single replaces, none ignores every write', () => {
    const mode = ref<'single' | 'none' | 'multiple'>('single');
    const onSelectionChange = vi.fn();
    const controls = useSelection<string>({ mode, onSelectionChange });
    controls.select('a');
    controls.select('b');
    expect(controls.keys.value).toEqual(['b']);
    controls.selectAll(Rows);
    expect(controls.keys.value).toEqual(['b']);

    mode.value = 'none';
    expect(controls.keys.value).toEqual([]);
    onSelectionChange.mockClear();
    controls.select('c');
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('normalises a multi-key seed down to the first key in single mode', () => {
    const controls = useSelection<string>({ mode: 'single', defaultSelectedKeys: ['b', 'c'] });
    expect(controls.keys.value).toEqual(['b']);
    expect(controls.count.value).toBe(1);
  });

  it('answers the header checkbox through status, toggleAll, invert and clear', () => {
    const controls = useSelection<string>({ defaultSelectedKeys: ['a', 'z'] });
    expect(controls.status(Rows)).toBe(SelectionStatus.Some);
    controls.toggleAll(Rows);
    expect(controls.status(Rows)).toBe(SelectionStatus.All);
    controls.toggleAll(Rows);
    expect(controls.keys.value).toEqual(['z']);
    controls.invert(['z', 'a']);
    expect(controls.keys.value).toEqual(['a']);
    controls.clear();
    expect(controls.count.value).toBe(0);
    expect(controls.status(Rows)).toBe(SelectionStatus.None);
  });

  it('keeps the anchor across plain clicks so a shift-click extends from it', () => {
    const controls = useSelection<string>();
    controls.toggle('b');
    controls.extend('d', Rows);
    expect(controls.keys.value).toEqual(['b', 'c', 'd']);
    controls.extend('a', Rows);
    expect(controls.keys.value).toEqual(['b', 'c', 'd', 'a']);
    expect(controls.state.value.anchor).toBe('b');
  });

  it('replaces the selection with the range when isAdditive is false', () => {
    const controls = useSelection<string>({ defaultSelectedKeys: ['e'] });
    controls.selectRange('a', 'c', Rows, { isAdditive: false });
    expect(controls.keys.value).toEqual(['a', 'b', 'c']);
  });

  it('clears the anchor with the selection', () => {
    const controls = useSelection<string>();
    controls.toggle('b');
    controls.clear();
    expect(controls.state.value.anchor).toBeNull();
    controls.extend('c', Rows);
    expect(controls.keys.value).toEqual(['c']);
  });
});

describe('useSelection controlled', () => {
  it('stores nothing: it reports the next keys and shows only what the owner passes', () => {
    const owned = ref<ReadonlyArray<string> | undefined>(['a']);
    const onSelectionChange = vi.fn();
    const controls = useSelection<string>({ selectedKeys: owned, onSelectionChange });
    controls.toggle('b');
    expect(onSelectionChange).toHaveBeenCalledWith(['a', 'b']);
    expect(controls.keys.value).toEqual(['a']);
    owned.value = ['a', 'b'];
    expect(controls.keys.value).toEqual(['a', 'b']);
  });

  it('keeps the anchor when the owner republishes its keys', () => {
    const owned = ref<ReadonlyArray<string> | undefined>([]);
    const controls = useSelection<string>({
      selectedKeys: owned,
      onSelectionChange: (next) => {
        owned.value = [...next];
      },
    });
    controls.toggle('b');
    owned.value = [...(owned.value ?? [])];
    controls.extend('d', Rows);
    expect(owned.value).toEqual(['b', 'c', 'd']);
  });

  it('normalises an owner value to the mode and falls back to the default when the owner clears it', () => {
    const owned = ref<ReadonlyArray<string> | undefined>(['a', 'b']);
    const controls = useSelection<string>({ mode: 'single', selectedKeys: owned, defaultSelectedKeys: ['c'] });
    expect(controls.keys.value).toEqual(['a']);
    owned.value = undefined;
    expect(controls.keys.value).toEqual(['c']);
  });
});

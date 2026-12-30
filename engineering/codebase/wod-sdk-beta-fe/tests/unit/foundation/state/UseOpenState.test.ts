import { describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { useOpenState, type OpenStateProps } from '@src/foundation/state';

describe('useOpenState', () => {
  it('is closed by default, and opens itself while no owner holds the state', () => {
    const emit = vi.fn();
    const { open, setOpen } = useOpenState({}, emit);
    expect(open.value).toBe(false);
    setOpen(true);
    expect(open.value).toBe(true);
    setOpen(true);
    expect(emit.mock.calls).toEqual([['update:open', true]]);
  });

  it('starts from defaultOpen', () => {
    expect(useOpenState({ defaultOpen: true }, vi.fn()).open.value).toBe(true);
  });

  it('only asks when an owner holds the state, also through an assignment', () => {
    const props = reactive<{ -readonly [K in keyof OpenStateProps]: OpenStateProps[K] }>({ open: false });
    const emit = vi.fn();
    const { open } = useOpenState(props, emit);
    open.value = true;
    expect(open.value).toBe(false);
    expect(emit).toHaveBeenCalledWith('update:open', true);
    props.open = true;
    expect(open.value).toBe(true);
  });
});

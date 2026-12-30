import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, reactive, shallowRef } from 'vue';
import { mount } from '@vue/test-utils';
import { useSheetDrag, type SheetDrag } from '@src/presentation/overlays/UseSheetDrag';

interface Setup {
  readonly rests: ReadonlyArray<number>;
  readonly index?: number;
  readonly canDismiss?: boolean;
  readonly isOpen?: boolean;
}

/** Mounts a handle inside a panel and hands back the live drag, the handle and the spies the host callbacks feed. */
async function mountDrag(setup: Setup) {
  const state = reactive({
    rests: [...setup.rests],
    index: setup.index ?? 0,
    canDismiss: setup.canDismiss ?? true,
    isOpen: setup.isOpen ?? true,
  });
  const onSettle = vi.fn<(index: number) => void>();
  const onDismiss = vi.fn<() => void>();
  let drag!: SheetDrag;
  const Harness = defineComponent({
    setup() {
      const handle = shallowRef<HTMLElement | null>(null);
      drag = useSheetDrag({
        handle,
        isOpen: () => state.isOpen,
        restHeights: () => state.rests,
        restIndex: () => state.index,
        canDismiss: () => state.canDismiss,
        onSettle,
        onDismiss,
      });
      return () => h('div', { 'data-panel': '' }, [h('div', { ref: handle, 'data-handle': '' })]);
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  await nextTick();
  return { wrapper, drag, state, onSettle, onDismiss, handle: wrapper.get('[data-handle]').element };
}

function pointer(type: string, clientY: number): PointerEvent {
  return new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 3, clientX: 10, clientY });
}

function key(name: string): KeyboardEvent {
  return new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
}

describe('useSheetDrag with one rest', () => {
  it('a drag down translates the panel', async () => {
    const { drag, handle } = await mountDrag({ rests: [300] });
    handle.dispatchEvent(pointer('pointerdown', 100));
    window.dispatchEvent(pointer('pointermove', 150));
    expect(drag.offset.value).toBe(50);
    expect(drag.height.value).toBeNull();
    expect(drag.isDragging.value).toBe(true);
  });

  it('a release past min(96, a third) closes when allowed', async () => {
    const tall = await mountDrag({ rests: [300] });
    tall.handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 120));
    window.dispatchEvent(pointer('pointerup', 120));
    expect(tall.onDismiss).toHaveBeenCalledTimes(1);
    expect(tall.drag.isDragging.value).toBe(false);
    expect(tall.drag.offset.value).toBe(120);

    const short = await mountDrag({ rests: [150] });
    short.handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 60));
    window.dispatchEvent(pointer('pointerup', 60));
    expect(short.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('the dismiss distance is capped at 96 px for a tall sheet', async () => {
    // Lowest rest 600: a third is 200, so only the 96 cap separates these two releases.
    const over = await mountDrag({ rests: [600] });
    over.handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 100));
    window.dispatchEvent(pointer('pointerup', 100));
    expect(over.onDismiss).toHaveBeenCalledTimes(1);

    const under = await mountDrag({ rests: [600] });
    under.handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 90));
    window.dispatchEvent(pointer('pointerup', 90));
    expect(under.onDismiss).not.toHaveBeenCalled();
    expect(under.drag.offset.value).toBe(0);
  });

  it('a shorter release springs back', async () => {
    const { drag, onDismiss, handle } = await mountDrag({ rests: [300] });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 80));
    window.dispatchEvent(pointer('pointerup', 80));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(drag.offset.value).toBe(0);
    expect(drag.height.value).toBeNull();
  });

  it('canDismiss false springs back from any distance', async () => {
    const { drag, onDismiss, handle } = await mountDrag({ rests: [300], canDismiss: false });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 280));
    window.dispatchEvent(pointer('pointerup', 280));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(drag.offset.value).toBe(0);
  });
});

describe('useSheetDrag with several rests', () => {
  it('a drag between them settles at the nearest', async () => {
    const { drag, onSettle, onDismiss, handle } = await mountDrag({ rests: [200, 400, 600], index: 1 });
    handle.dispatchEvent(pointer('pointerdown', 500));
    window.dispatchEvent(pointer('pointermove', 350));
    expect(drag.height.value).toBe(550);
    expect(drag.offset.value).toBe(0);
    window.dispatchEvent(pointer('pointerup', 350));
    expect(onSettle).toHaveBeenCalledExactlyOnceWith(2);
    expect(onDismiss).not.toHaveBeenCalled();
    expect(drag.height.value).toBeNull();
  });

  it('below the lowest the height holds and the panel translates', async () => {
    const { drag, handle } = await mountDrag({ rests: [200, 400], index: 0 });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 40));
    expect(drag.height.value).toBe(200);
    expect(drag.offset.value).toBe(40);
  });

  it('a height above the highest rest stops at the highest', async () => {
    const { drag, handle } = await mountDrag({ rests: [200, 400], index: 1 });
    handle.dispatchEvent(pointer('pointerdown', 500));
    window.dispatchEvent(pointer('pointermove', 100));
    expect(drag.height.value).toBe(400);
  });
});

describe('useSheetDrag edges', () => {
  it('pointercancel returns to the start rest', async () => {
    const { drag, onSettle, onDismiss, handle } = await mountDrag({ rests: [200, 400], index: 1 });
    handle.dispatchEvent(pointer('pointerdown', 500));
    window.dispatchEvent(pointer('pointermove', 550));
    expect(drag.height.value).toBe(350);
    window.dispatchEvent(pointer('pointercancel', 550));
    expect(onSettle).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(drag.height.value).toBeNull();
    expect(drag.offset.value).toBe(0);
    expect(drag.isDragging.value).toBe(false);
  });

  it('ArrowUp and ArrowDown step the rest; ArrowDown at the lowest closes only when allowed', async () => {
    const { drag, state, onSettle, onDismiss } = await mountDrag({ rests: [200, 400, 600], index: 1 });
    const up = key('ArrowUp');
    drag.onKeydown(up);
    expect(up.defaultPrevented).toBe(true);
    expect(onSettle).toHaveBeenLastCalledWith(2);

    const down = key('ArrowDown');
    drag.onKeydown(down);
    expect(down.defaultPrevented).toBe(true);
    expect(onSettle).toHaveBeenLastCalledWith(0);

    state.index = 2;
    drag.onKeydown(key('ArrowUp'));
    expect(onSettle).toHaveBeenCalledTimes(2);

    state.index = 0;
    drag.onKeydown(key('ArrowDown'));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    state.canDismiss = false;
    drag.onKeydown(key('ArrowDown'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('a closed panel takes no drag', async () => {
    const { drag, onSettle, onDismiss, handle } = await mountDrag({ rests: [300], isOpen: false });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 200));
    window.dispatchEvent(pointer('pointerup', 200));
    expect(drag.offset.value).toBe(0);
    expect(drag.height.value).toBeNull();
    expect(drag.isDragging.value).toBe(false);
    expect(onSettle).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('unmounting mid-drag fires nothing afterwards and leaves no window listener', async () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { wrapper, onSettle, onDismiss, handle } = await mountDrag({ rests: [300] });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 200));
    const added = add.mock.calls.filter(([type]) => String(type).startsWith('pointer'));
    wrapper.unmount();
    const removed = remove.mock.calls.filter(([type]) => String(type).startsWith('pointer'));
    for (const [type, listener] of added) {
      expect(removed.some(([t, l]) => t === type && l === listener)).toBe(true);
    }
    expect(added.length).toBeGreaterThan(0);
    window.dispatchEvent(pointer('pointermove', 250));
    window.dispatchEvent(pointer('pointerup', 250));
    expect(onSettle).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    add.mockRestore();
    remove.mockRestore();
  });

  it('a dismissal leaves the exit its offset, and an owner that refuses gets the panel back at rest', async () => {
    const pull = (handle: Element): void => {
      handle.dispatchEvent(pointer('pointerdown', 0));
      window.dispatchEvent(pointer('pointermove', 120));
      window.dispatchEvent(pointer('pointerup', 120));
    };
    const closing = await mountDrag({ rests: [300] });
    closing.onDismiss.mockImplementation(() => {
      closing.state.isOpen = false;
    });
    pull(closing.handle);
    await nextTick();
    expect(closing.drag.offset.value).toBe(120);

    const pinned = await mountDrag({ rests: [300] });
    pull(pinned.handle);
    await nextTick();
    expect(pinned.onDismiss).toHaveBeenCalledTimes(1);
    expect(pinned.drag.offset.value).toBe(0);
  });

  it('opens again with no drag left', async () => {
    const { drag, state, handle } = await mountDrag({ rests: [300] });
    handle.dispatchEvent(pointer('pointerdown', 0));
    window.dispatchEvent(pointer('pointermove', 50));
    expect(drag.offset.value).toBe(50);
    state.isOpen = false;
    await nextTick();
    expect(drag.offset.value).toBe(50);
    state.isOpen = true;
    await nextTick();
    expect(drag.offset.value).toBe(0);
    expect(drag.height.value).toBeNull();
    expect(drag.isDragging.value).toBe(false);
  });
});

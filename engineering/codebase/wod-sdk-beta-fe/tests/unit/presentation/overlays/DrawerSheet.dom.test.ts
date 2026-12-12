import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, reactive } from 'vue';
import { Drawer, DrawerContent, DrawerTitle } from '@src/presentation/overlays/drawer';

/*
 * The bottom Drawer as a sheet: `snapPoints` give it rests, a handle, and a drag between them. The cases mirror the
 * BottomSheet ones they replace, plus the Drawer-only ones: a close-only handle and the ignored non-bottom sides.
 */

const wrappers: VueWrapper[] = [];
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle(): Promise<void> {
  for (let tick = 0; tick < 4; tick += 1) await nextTick();
  const at = Date.now();
  while (Date.now() === at) await Promise.resolve();
}

function dialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=dialog]');
}

function handle(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-sheet-handle]');
}

function key(target: Element, name: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

/**
 * Mounts `Drawer` open on a side with one `DrawerContent` carrying `sheetProps`; `root` merges into the Drawer.
 * `sheetProps` is returned reactive, so a case can change what the host binds.
 */
function mountSheet(
  sheetProps: Record<string, unknown> = {},
  root: Record<string, unknown> = {},
): VueWrapper & { sheet: Record<string, unknown> } {
  const sheet = reactive<Record<string, unknown>>({ snapPoints: ['half', 'tall', 'full'], ...sheetProps });
  const wrapper = mount(Drawer, {
    props: { defaultOpen: true, side: 'bottom', ...root },
    slots: {
      default: () => h(DrawerContent, { ...sheet }, () => [h(DrawerTitle, null, () => 'Filters'), h('p', 'Places')]),
    },
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  return Object.assign(wrapper, { sheet });
}

describe('DrawerContent as a bottom sheet', () => {
  it('rests at its first snap and names its handle', async () => {
    mountSheet();
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('half');
    const grip = handle()!;
    expect(grip.getAttribute('role')).toBe('separator');
    expect(grip.getAttribute('aria-label')).toBe('Resize sheet');
    expect(grip.getAttribute('aria-valuetext')).toBe('Height 1 of 3');
    expect(document.activeElement).toBe(grip);
  });

  it('steps the snap with the arrows and emits update:snap', async () => {
    const onSnap = vi.fn();
    mountSheet({ 'onUpdate:snap': onSnap });
    await settle();
    key(handle()!, 'ArrowUp');
    key(handle()!, 'ArrowUp');
    key(handle()!, 'ArrowUp');
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('full');
    expect(handle()!.getAttribute('aria-valuenow')).toBe('2');
    expect(handle()!.getAttribute('aria-valuetext')).toBe('Height 3 of 3');
    expect(onSnap.mock.calls).toEqual([['tall'], ['full']]);
  });

  it('closes from the lowest snap with ArrowDown, unless dragging to dismiss is off', async () => {
    const wrapper = mountSheet();
    await settle();
    key(handle()!, 'ArrowDown');
    await settle();
    expect(wrapper.emitted('update:open')).toEqual([[false]]);

    const pinned = mountSheet({ canDragToDismiss: false });
    await settle();
    key(document.querySelectorAll<HTMLElement>('[data-sheet-handle]')[1]!, 'ArrowDown');
    await settle();
    expect(pinned.emitted('update:open')).toBeUndefined();
  });

  it('follows v-model:snap, and holds its rest until the prop changes', async () => {
    const onSnap = vi.fn();
    const wrapper = mountSheet({ snap: 'tall', 'onUpdate:snap': onSnap });
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('tall');
    expect(handle()!.getAttribute('aria-valuenow')).toBe('1');
    key(handle()!, 'ArrowUp');
    await settle();
    expect(onSnap.mock.calls).toEqual([['full']]);
    expect(dialog()!.getAttribute('data-snap')).toBe('tall');

    wrapper.sheet.snap = 'full';
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('full');
  });

  it('reopens an uncontrolled sheet at defaultSnap', async () => {
    const wrapper = mountSheet({ defaultSnap: 'tall' }, { open: true });
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('tall');
    key(handle()!, 'ArrowUp');
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('full');

    await wrapper.setProps({ open: false });
    await settle();
    expect(dialog()?.getAttribute('data-state')).not.toBe('open');
    await wrapper.setProps({ open: true });
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('tall');
  });

  it('follows the root for Escape', async () => {
    const wrapper = mountSheet({}, { canDismissOnEscape: false });
    await settle();
    key(handle()!, 'Escape');
    await settle();
    expect(wrapper.emitted('update:open')).toBeUndefined();
    await wrapper.setProps({ canDismissOnEscape: true });
    key(handle()!, 'Escape');
    await settle();
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('keeps a single rest as a handle drawn for the pointer only', async () => {
    mountSheet({ snapPoints: ['tall'] });
    await settle();
    expect(dialog()!.getAttribute('data-snap')).toBe('tall');
    expect(handle()!.getAttribute('aria-hidden')).toBe('true');
    expect(handle()!.getAttribute('role')).toBeNull();
    expect(handle()!.getAttribute('tabindex')).toBeNull();
  });
});

describe('DrawerContent without snap points', () => {
  it('adds a close-only handle when canDragToDismiss is set alone', async () => {
    mountSheet({ snapPoints: undefined, canDragToDismiss: true });
    await settle();
    expect(handle()!.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('[role=separator]')).toBeNull();
    expect(dialog()!.hasAttribute('data-snap')).toBe(false);
  });

  it('draws no handle on a bottom drawer that asks for neither', async () => {
    mountSheet({ snapPoints: undefined });
    await settle();
    expect(handle()).toBeNull();
    expect(dialog()!.hasAttribute('data-snap')).toBe(false);
  });

  it('ignores snap points on a side drawer', async () => {
    mountSheet({ canDragToDismiss: true }, { side: 'right' });
    await settle();
    expect(handle()).toBeNull();
    expect(dialog()!.hasAttribute('data-snap')).toBe(false);
  });
});

describe('DrawerContent dev warnings', () => {
  function warnings(spy: { mock: { calls: unknown[][] } }): string[] {
    return spy.mock.calls.map((call) => String(call[0])).filter((text) => text.includes('[DrawerContent]'));
  }

  it('warns once when snapPoints sit on a side drawer', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountSheet({}, { side: 'right' });
    await settle();
    expect(warnings(warn)).toHaveLength(1);
    expect(warnings(warn)[0]).toContain('side="bottom"');
  });

  it('warns once when size sits beside snapPoints', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountSheet({ size: 'lg' });
    await settle();
    expect(warnings(warn)).toHaveLength(1);
    expect(warnings(warn)[0]).toContain('`size` is ignored');
  });

  it('warns nothing on a plain bottom sheet', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountSheet();
    await settle();
    expect(warnings(warn)).toEqual([]);
  });
});

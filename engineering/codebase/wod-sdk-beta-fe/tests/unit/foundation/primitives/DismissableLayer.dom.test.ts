import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, effectScope, h, nextTick, ref, shallowRef, Teleport, type PropType, type VNode } from 'vue';
import { DismissableLayer, Portal, useDismissableLayer } from '@src/foundation/primitives';
import { useEscape } from '@src/foundation/shortcuts';

/* The rules of the layer stack: who takes Escape, and whom an outside press dismisses. */

/** Renders a layer whose owner stays mounted, with its panel in a portal, as a tooltip or a hover card is built. */
const Hover = defineComponent({
  props: {
    isOpen: { type: Boolean, default: true },
    label: { type: String, default: 'hover' },
    onOutside: { type: Function as PropType<() => void>, default: undefined },
    onKey: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props, { slots }) {
    const node = shallowRef<HTMLElement | null>(null);
    useDismissableLayer({
      node,
      isEnabled: () => props.isOpen,
      isPassthrough: true,
      onEscape: () => props.onKey?.(),
      onOutsidePointerDown: () => props.onOutside?.(),
    });
    return () => [
      slots.default?.(),
      h(Portal, () => h('div', { ref: (el) => (node.value = el as HTMLElement), 'data-panel': props.label })),
    ];
  },
});

async function render(content: () => VNode | Array<VNode | null>): Promise<VueWrapper> {
  const wrapper = mount(defineComponent({ setup: () => content }), { attachTo: document.body });
  await nextTick();
  await nextTick();
  return wrapper;
}

function escape(): void {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

function press(target: Element = document.body): void {
  target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
}

const panel = (label: string): Element => document.querySelector(`[data-panel="${label}"]`)!;

describe('Escape', () => {
  it('goes to the logical nested top layer only, and to the next one once that closes', async () => {
    const isInnerOpen = ref(true);
    const onOuter = vi.fn();
    const onInner = vi.fn();
    await render(() =>
      h(DismissableLayer, { onEscape: onOuter }, () =>
        isInnerOpen.value ? h(Teleport, { to: 'body' }, h(DismissableLayer, { onEscape: onInner })) : null,
      ),
    );
    escape();
    expect(onInner).toHaveBeenCalledOnce();
    expect(onOuter).not.toHaveBeenCalled();
    isInnerOpen.value = false;
    await nextTick();
    escape();
    expect(onInner).toHaveBeenCalledOnce();
    expect(onOuter).toHaveBeenCalledOnce();
  });

  it('does not reach an underlying layer when the top callback unmounts synchronously', async () => {
    const onOuter = vi.fn();
    const onInner = vi.fn(() => inner.unmount());
    await render(() => h(DismissableLayer, { onEscape: onOuter }));
    const inner = await render(() => h(DismissableLayer, { onEscape: onInner }));
    escape();
    expect(onInner).toHaveBeenCalledOnce();
    expect(onOuter).not.toHaveBeenCalled();
  });

  it('stops at a layer that ignores it', async () => {
    const onOuter = vi.fn();
    const onInner = vi.fn();
    await render(() => h(DismissableLayer, { onEscape: onOuter }));
    await render(() => h(DismissableLayer, { onEscape: onInner, canDismissOnEscape: false }));
    escape();
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
  });

  it('follows the open state of an owner that stays mounted: the last one opened is on top', async () => {
    const isOpen = ref(false);
    const onHover = vi.fn();
    const onDialog = vi.fn();
    await render(() => h(Hover, { isOpen: isOpen.value, onKey: onHover }));
    await render(() => h(DismissableLayer, { onEscape: onDialog }));
    escape();
    expect(onDialog).toHaveBeenCalledOnce();
    isOpen.value = true;
    await nextTick();
    escape();
    expect(onHover).toHaveBeenCalledOnce();
    expect(onDialog).toHaveBeenCalledOnce();
    isOpen.value = false;
    await nextTick();
    escape();
    expect(onDialog).toHaveBeenCalledTimes(2);
  });

  it.each(['isEnabled', 'node'])(
    'leaves a layer where it is when its `%s` getter re-runs with the same answer',
    async (option) => {
      const count = ref(1);
      const isDialogOpen = ref(false);
      const onBar = vi.fn();
      const onDialog = vi.fn();
      const Bar = defineComponent(() => {
        const node = shallowRef<HTMLElement | null>(null);
        useDismissableLayer(
          option === 'node'
            ? { node: () => (count.value > 0 ? node.value : null), onEscape: onBar }
            : { isEnabled: () => count.value > 0, onEscape: onBar },
        );
        return () => h('div', { ref: (el) => (node.value = el as HTMLElement | null) });
      });
      await render(() => h(Bar));
      await render(() => (isDialogOpen.value ? h(DismissableLayer, { onEscape: onDialog }) : h('span')));
      isDialogOpen.value = true;
      await nextTick();

      count.value = 2;
      await nextTick();
      escape();
      expect(onDialog).toHaveBeenCalledOnce();
      expect(onBar).not.toHaveBeenCalled();
    },
  );

  it('keeps a layer under the one opened from it, even when it opens later', async () => {
    const isOpen = ref(false);
    const onOwner = vi.fn();
    const onChild = vi.fn();
    await render(() =>
      h(Hover, { isOpen: isOpen.value, onKey: onOwner }, () => h(DismissableLayer, { onEscape: onChild })),
    );
    isOpen.value = true;
    await nextTick();
    escape();
    expect(onChild).toHaveBeenCalledOnce();
    expect(onOwner).not.toHaveBeenCalled();
  });

  it('reaches a layer that has no element', async () => {
    const onEscape = vi.fn();
    await render(() =>
      h(
        defineComponent(() => {
          useDismissableLayer({ onEscape });
          return () => null;
        }),
      ),
    );
    escape();
    expect(onEscape).toHaveBeenCalledOnce();
  });

  it('closes one layer per press with a useEscape panel under an open popover', async () => {
    const isPanelOpen = ref(true);
    const isPopoverOpen = ref(true);
    const Panel = defineComponent(() => {
      useEscape(() => (isPanelOpen.value = false), isPanelOpen);
      return () => null;
    });
    await render(() => h(Panel));
    await render(() => [
      isPopoverOpen.value ? h(DismissableLayer, { onEscape: () => (isPopoverOpen.value = false) }) : null,
    ]);
    escape();
    expect(isPopoverOpen.value).toBe(false);
    expect(isPanelOpen.value).toBe(true);
    await nextTick();
    escape();
    expect(isPanelOpen.value).toBe(false);
  });

  it('takes a useEscape of an effect scope outside a component until the scope stops', async () => {
    const onEscape = vi.fn();
    const scope = effectScope();
    scope.run(() => useEscape(onEscape));
    await nextTick();
    escape();
    expect(onEscape).toHaveBeenCalledOnce();
    scope.stop();
    escape();
    expect(onEscape).toHaveBeenCalledOnce();
  });
});

describe('an outside press', () => {
  it('dismisses the top layer only, and nothing while that layer ignores it', async () => {
    const isDisabled = ref(false);
    const onOuter = vi.fn();
    const onInner = vi.fn();
    await render(() =>
      h(DismissableLayer, { onOutsidePointerDown: onOuter }, () =>
        h(
          Teleport,
          { to: 'body' },
          h(DismissableLayer, { onOutsidePointerDown: onInner, canDismissOnOutsideClick: !isDisabled.value }, () =>
            h('button', { 'data-panel': 'inner' }),
          ),
        ),
      ),
    );
    press(panel('inner'));
    expect(onInner).not.toHaveBeenCalled();
    press();
    expect(onInner).toHaveBeenCalledOnce();
    isDisabled.value = true;
    await nextTick();
    press();
    expect(onInner).toHaveBeenCalledOnce();
    expect(onOuter).not.toHaveBeenCalled();
  });

  it('passes through a hover layer to the one below', async () => {
    const onHover = vi.fn();
    const onDialog = vi.fn();
    const onPage = vi.fn();
    await render(() => h(DismissableLayer, { onOutsidePointerDown: onPage }));
    await render(() => h(DismissableLayer, { onOutsidePointerDown: onDialog }));
    await render(() => h(Hover, { onOutside: onHover }));
    press();
    expect(onHover).toHaveBeenCalledOnce();
    expect(onDialog).toHaveBeenCalledOnce();
    expect(onPage).not.toHaveBeenCalled();
  });

  it('passes through a useEscape layer, which has no panel to be outside of', async () => {
    const onDialog = vi.fn();
    await render(() => h(DismissableLayer, { onOutsidePointerDown: onDialog }));
    await render(() =>
      h(
        defineComponent(() => {
          useEscape(() => undefined);
          return () => null;
        }),
      ),
    );
    press();
    expect(onDialog).toHaveBeenCalledOnce();
  });

  it('counts a hover panel as inside the layer it was opened from, and outside any other', async () => {
    const onOwner = vi.fn();
    const onHover = vi.fn();
    const owner = await render(() =>
      h(DismissableLayer, { onOutsidePointerDown: onOwner }, () => h(Hover, { label: 'own', onOutside: onHover })),
    );
    press(panel('own'));
    expect(onOwner).not.toHaveBeenCalled();
    expect(onHover).not.toHaveBeenCalled();
    owner.unmount();

    const onOther = vi.fn();
    await render(() => h(DismissableLayer, { onOutsidePointerDown: onOther }));
    await render(() => h(Hover, { label: 'unrelated' }));
    press(panel('unrelated'));
    expect(onOther).toHaveBeenCalledOnce();
  });

  it('counts portalled content that is no layer as inside every layer around it', async () => {
    const onOuter = vi.fn();
    const onInner = vi.fn();
    const isInnerOpen = ref(true);
    const list = (): VNode => h(Portal, () => h('ul', { 'data-panel': 'list' }));
    await render(() =>
      h(DismissableLayer, { onOutsidePointerDown: onOuter }, () =>
        h(Hover, { isOpen: isInnerOpen.value, onOutside: onInner }, list),
      ),
    );
    press(panel('list'));
    isInnerOpen.value = false;
    await nextTick();
    press(panel('list'));
    expect(onInner).not.toHaveBeenCalled();
    expect(onOuter).not.toHaveBeenCalled();
  });

  it('dismisses nothing from a persistent portal', async () => {
    const onLayer = vi.fn();
    await render(() => h(Portal, { isPersistent: true }, () => h('div', { 'data-panel': 'notice' }, 'Saved')));
    await render(() => h(DismissableLayer, { onOutsidePointerDown: onLayer }));
    press(panel('notice'));
    expect(onLayer).not.toHaveBeenCalled();
    press();
    expect(onLayer).toHaveBeenCalledOnce();
  });
});

describe('the document', () => {
  it('carries one listener pair however many layers are open, and none after the last closes', async () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const names = (spy: typeof add): Array<string> =>
      spy.mock.calls.map(([name]) => name).filter((name) => name === 'keydown' || name === 'pointerdown');
    const first = await render(() => h(DismissableLayer));
    const second = await render(() => h(DismissableLayer));
    expect(names(add)).toEqual(['keydown', 'pointerdown']);
    first.unmount();
    expect(names(remove as unknown as typeof add)).toEqual([]);
    second.unmount();
    expect(names(remove as unknown as typeof add)).toEqual(['keydown', 'pointerdown']);
  });

  it('has a stack of its own', async () => {
    const onPage = vi.fn();
    const onFrame = vi.fn();
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const owner = frame.contentDocument!;
    await render(() => h(DismissableLayer, { onEscape: onPage }));
    mount(DismissableLayer, { props: { onEscape: onFrame }, attachTo: owner.body });
    await nextTick();
    owner.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(onFrame).toHaveBeenCalledOnce();
    expect(onPage).not.toHaveBeenCalled();
    escape();
    expect(onPage).toHaveBeenCalledOnce();
  });
});

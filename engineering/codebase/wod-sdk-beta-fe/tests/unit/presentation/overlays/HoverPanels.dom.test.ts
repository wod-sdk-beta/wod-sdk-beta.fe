import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref, shallowRef, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { AnchoredPositioner, Placement } from '@src/foundation/primitives';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
} from '@src/presentation/overlays';

beforeEach(() => {
  vi.useFakeTimers();
});

const pointer = (type: string): PointerEvent => new PointerEvent(type, { pointerType: 'mouse' });
const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
};
const tick = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);
const tip = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=tooltip]');
const card = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-card]');

/** Mounts a card with no delay to speak of; `open` is controlled when the caller passes a ref. */
function mountCard(open?: { value: boolean }, rootProps: Record<string, unknown> = {}) {
  const changes: Array<boolean> = [];
  const wrapper = mount(
    {
      render: () =>
        h(
          HoverCard,
          {
            openDelayMs: 10,
            closeDelayMs: 10,
            ...rootProps,
            ...(open ? { open: open.value } : {}),
            'onUpdate:open': (next: boolean) => {
              changes.push(next);
              if (open) open.value = next;
            },
          },
          () => [
            h(HoverCardTrigger, () => h('a', { href: '#ada' }, '@ada')),
            h(HoverCardContent, { 'data-card': '' }, () => 'Ada Lovelace'),
          ],
        ),
    },
    { attachTo: document.body },
  );
  return { wrapper, changes, trigger: document.body.querySelector('a')! };
}

describe('HoverCard hover channels', () => {
  it('stays open after the pointer leaves a trigger that still has focus', async () => {
    const { changes, trigger } = mountCard();
    await tick();
    trigger.dispatchEvent(new FocusEvent('focus'));
    await tick(20);
    expect(card()).not.toBeNull();

    trigger.dispatchEvent(pointer('pointerenter'));
    trigger.dispatchEvent(pointer('pointerleave'));
    await tick(50);
    expect(changes).toEqual([true]);

    trigger.dispatchEvent(new FocusEvent('blur'));
    await tick(20);
    expect(changes).toEqual([true, false]);
  });

  it('forgets a pointer on the card when the card closes under it', async () => {
    const open = ref(false);
    const { trigger } = mountCard(open);
    await tick();
    trigger.dispatchEvent(pointer('pointerenter'));
    await tick(20);
    trigger.dispatchEvent(pointer('pointerleave'));
    card()!.dispatchEvent(pointer('pointerenter'));
    open.value = false;
    await tick(200);
    expect(card()).toBeNull();

    trigger.dispatchEvent(pointer('pointerenter'));
    await tick(20);
    expect(card()).not.toBeNull();
    trigger.dispatchEvent(pointer('pointerleave'));
    await tick(20);
    expect(open.value).toBe(false);
  });

  it('closes on Escape and opens again on the next pointer enter', async () => {
    const { changes, trigger } = mountCard();
    await tick();
    trigger.dispatchEvent(new FocusEvent('focus'));
    await tick(20);
    escape();
    await tick(50);
    expect(changes).toEqual([true, false]);

    trigger.dispatchEvent(pointer('pointerenter'));
    await tick(20);
    expect(changes).toEqual([true, false, true]);
  });
});

describe('HoverCardContent', () => {
  it('mounts its positioner only while the card is open', async () => {
    const open = ref(false);
    const { wrapper } = mountCard(open);
    await tick();
    expect(wrapper.findComponent(AnchoredPositioner).exists()).toBe(false);

    open.value = true;
    await tick(20);
    expect(card()).not.toBeNull();

    open.value = false;
    await tick(200);
    expect(card()).toBeNull();
    expect(wrapper.findComponent(AnchoredPositioner).exists()).toBe(false);
  });

  it('places the card by the root placement and keeps the caller class on the panel', async () => {
    const { wrapper } = mountCard(ref(true), { placement: Placement.TopStart });
    await tick(20);
    expect(wrapper.findComponent(AnchoredPositioner).props('placement')).toBe(Placement.TopStart);
    expect(card()!.parentElement!.classList.contains('z-popover')).toBe(true);
  });
});

describe('a hover panel over a popover', () => {
  function mountUnderTooltip() {
    const isPopoverOpen = shallowRef(true);
    mount(
      {
        render: () =>
          h('div', [
            h(Popover, { open: isPopoverOpen.value, 'onUpdate:open': (next) => (isPopoverOpen.value = next) }, () => [
              h(PopoverTrigger, null, () => 'More'),
              h(PopoverContent, null, () => 'Popover body'),
            ]),
          ]),
      },
      { attachTo: document.body },
    );
    return isPopoverOpen;
  }

  const mountTip = (): VueWrapper =>
    mount(Tooltip, {
      props: { content: 'Hint', defaultOpen: true, fadeDurationMs: 0 },
      slots: { default: '<button>Over</button>' },
      attachTo: document.body,
    });

  it('takes Escape before the popover below it, one layer a press', async () => {
    const isPopoverOpen = mountUnderTooltip();
    await tick(50);
    mountTip();
    await tick(50);
    expect(tip()).not.toBeNull();

    escape();
    await tick(50);
    expect(tip()).toBeNull();
    expect(isPopoverOpen.value).toBe(true);

    escape();
    await tick(50);
    expect(isPopoverOpen.value).toBe(false);
  });

  it('lets an outside press through to the popover below it', async () => {
    const isPopoverOpen = mountUnderTooltip();
    await tick(50);
    mountTip();
    await tick(50);

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await tick(50);
    expect(isPopoverOpen.value).toBe(false);
  });
});

describe('a hover panel that is closing', () => {
  /** Opens a popover around the trigger, then leaves the trigger, so only the close delay keeps the panel up. */
  async function leavePanel(panel: () => VNode) {
    const isPopoverOpen = shallowRef(true);
    mount(
      {
        render: () =>
          h(Popover, { open: isPopoverOpen.value, 'onUpdate:open': (next) => (isPopoverOpen.value = next) }, () => [
            h(PopoverTrigger, null, () => 'More'),
            h(PopoverContent, { canAutoFocus: false }, panel),
          ]),
      },
      { attachTo: document.body },
    );
    await tick(50);
    const trigger = document.querySelector('[data-over]')!;
    trigger.dispatchEvent(pointer('pointerenter'));
    await tick(20);
    trigger.dispatchEvent(pointer('pointerleave'));
    await tick(10);
    return isPopoverOpen;
  }

  it('leaves Escape to the popover below a tooltip', async () => {
    const isPopoverOpen = await leavePanel(() =>
      h(Tooltip, { content: 'Hint', openDelayMs: 0, closeDelayMs: 100 }, () =>
        h('button', { 'data-over': '' }, 'Over'),
      ),
    );
    expect(tip()).not.toBeNull();
    escape();
    await tick(10);
    expect(isPopoverOpen.value).toBe(false);
  });

  it('leaves Escape to the popover below a hover card', async () => {
    const isPopoverOpen = await leavePanel(() =>
      h(HoverCard, { openDelayMs: 0, closeDelayMs: 100 }, () => [
        h(HoverCardTrigger, () => h('a', { href: '#ada', 'data-over': '' }, '@ada')),
        h(HoverCardContent, { 'data-card': '' }, () => 'Ada Lovelace'),
      ]),
    );
    expect(card()).not.toBeNull();
    escape();
    await tick(10);
    expect(isPopoverOpen.value).toBe(false);
  });
});

describe('Tooltip content', () => {
  it.each([
    { content: 0, text: '0' },
    { content: '', text: undefined },
  ])('shows $text for $content', async ({ content, text }) => {
    mount(Tooltip, {
      props: { content, defaultOpen: true, fadeDurationMs: 0 },
      slots: { default: '<button>Unread</button>' },
      attachTo: document.body,
    });
    await tick(20);
    expect(tip()?.textContent).toBe(text);
  });
});

describe('Tooltip body attributes', () => {
  it('takes a data attribute that first appears after mount', async () => {
    const bag = shallowRef<Record<string, unknown>>({});
    mount(
      {
        render: () =>
          h(Tooltip, { content: 'Hint', defaultOpen: true, fadeDurationMs: 0, ...bag.value }, () =>
            h('button', 'Over'),
          ),
      },
      { attachTo: document.body },
    );
    await tick(50);
    expect(tip()).not.toBeNull();

    bag.value = { 'data-late': 'yes' };
    await nextTick();
    expect(tip()!.getAttribute('data-late')).toBe('yes');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { Bell, Pencil, Settings } from 'lucide-vue-next';
import {
  SpeedDialGroup,
  SpeedDialGroupAction,
  SpeedDialGroupTrigger,
  type SpeedDialGroupDirection,
} from '@src/presentation/actions/speedDialGroup';
import { DismissableLayer } from '@src/foundation/primitives';
import { settle } from '../../../support/Async';

function dial(): VueWrapper {
  return mount(SpeedDialGroup, {
    props: { defaultOpen: true },
    slots: {
      default: () => [
        h(SpeedDialGroupTrigger),
        h(SpeedDialGroupAction, { 'aria-label': 'First' }),
        h(SpeedDialGroupAction, { 'aria-label': 'Unavailable', disabled: true }),
        h(SpeedDialGroupAction, { 'aria-label': 'Aria inactive', 'aria-disabled': 'true' }),
        h(SpeedDialGroupAction, { 'aria-label': 'Last' }),
      ],
    },
    attachTo: document.body,
  });
}

/** Mounts an open dial inside a layer that stands for a modal, with a button in that layer beside the dial. */
async function layeredDial() {
  const escape = vi.fn();
  const outside = vi.fn();
  const openChange = vi.fn();
  mount(
    defineComponent({
      render: () =>
        h(DismissableLayer, { onEscape: escape, onOutsidePointerDown: outside }, () => [
          h('button', { id: 'beside' }, 'Beside'),
          h(SpeedDialGroup, { defaultOpen: true, 'onUpdate:open': openChange }, () => [
            h(SpeedDialGroupTrigger),
            h(SpeedDialGroupAction, { 'aria-label': 'Edit' }),
          ]),
        ]),
    }),
    { attachTo: document.body },
  );
  await settle();
  const press = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  return { escape, outside, openChange, press };
}

describe('SpeedDialGroup layers', () => {
  it('closes on Escape without reaching the layer around it, which takes the next one', async () => {
    const { escape, openChange } = await layeredDial();
    const pressEscape = () =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    pressEscape();
    await settle();
    expect(openChange.mock.calls).toEqual([[false]]);
    expect(escape).not.toHaveBeenCalled();
    pressEscape();
    expect(escape).toHaveBeenCalledOnce();
  });

  it('closes on a press beside it and lets the layer around it judge that press too', async () => {
    const { outside, openChange, press } = await layeredDial();
    press(document.querySelector('[aria-haspopup=menu]')!);
    expect(openChange).not.toHaveBeenCalled();
    press(document.getElementById('beside')!);
    await settle();
    expect(openChange.mock.calls).toEqual([[false]]);
    expect(outside).not.toHaveBeenCalled();
  });

  it('passes a press outside both on to the layer around it', async () => {
    const { outside, openChange, press } = await layeredDial();
    press(document.body);
    await settle();
    expect(openChange.mock.calls).toEqual([[false]]);
    expect(outside).toHaveBeenCalledOnce();
  });
});

describe('SpeedDialGroup inside a shadow root', () => {
  it('takes a press inside its own tree as inside, and one in the page as outside', async () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const target = document.createElement('div');
    shadow.append(target);
    document.body.append(host);
    const openChange = vi.fn();
    mount(SpeedDialGroup, {
      props: { defaultOpen: true, 'onUpdate:open': openChange },
      slots: { default: () => [h(SpeedDialGroupTrigger), h(SpeedDialGroupAction, { 'aria-label': 'Edit' })] },
      attachTo: target,
    });
    await settle();
    const press = (element: Element) =>
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    press(shadow.querySelector('[role=menuitem]')!);
    expect(openChange).not.toHaveBeenCalled();
    press(document.body);
    expect(openChange.mock.calls).toEqual([[false]]);
  });
});

describe('SpeedDialGroupTrigger and SpeedDialGroupAction content', () => {
  it('draws the `closedIcon` and `openIcon` slots by the state of the dial', async () => {
    const wrapper = mount(SpeedDialGroup, {
      slots: {
        default: () => [
          h(SpeedDialGroupTrigger, null, {
            closedIcon: () => h('i', { 'data-closed': '' }),
            openIcon: () => h('i', { 'data-open': '' }),
          }),
        ],
      },
    });
    expect(wrapper.find('[data-closed]').exists()).toBe(true);
    await wrapper.get('[aria-haspopup=menu]').trigger('click');
    expect(wrapper.find('[data-open]').exists()).toBe(true);
    expect(wrapper.find('[data-closed]').exists()).toBe(false);
  });

  it('draws the icon and text props where no slot is filled', async () => {
    const wrapper = mount(SpeedDialGroup, {
      slots: {
        default: () => [
          h(SpeedDialGroupTrigger, { closedIcon: Bell, openIcon: Settings }),
          h(SpeedDialGroupAction, { 'aria-label': 'Edit', icon: Pencil, tooltip: 'Edit it' }),
        ],
      },
    });
    expect(wrapper.findComponent(Bell).exists()).toBe(true);
    expect(wrapper.findComponent(Settings).exists()).toBe(false);
    await wrapper.get('[aria-haspopup=menu]').trigger('click');
    expect(wrapper.findComponent(Settings).exists()).toBe(true);
    expect(wrapper.findComponent(Bell).exists()).toBe(false);
    expect(wrapper.findComponent(Pencil).exists()).toBe(true);
    expect(wrapper.get('[role=menuitem] svg').attributes('width')).toBe('16');
    expect(wrapper.get('li').text()).toContain('Edit it');
  });
});

describe('SpeedDialGroup gap', () => {
  it.each([
    { gap: undefined, step: 3 },
    { gap: '6', step: 6 },
  ])('spaces its actions by step $step of the spacing scale', ({ gap, step }) => {
    const wrapper = mount(SpeedDialGroup, {
      props: { defaultOpen: true, gap: gap as never },
      slots: { default: () => [h(SpeedDialGroupAction, { 'aria-label': 'Edit' })] },
    });
    expect(wrapper.get('[role=menu]').attributes('style')).toContain(`gap: calc(var(--spacing) * ${step});`);
  });
});

describe('SpeedDialGroup interaction ownership', () => {
  /** Presses `key` on the focused element and returns the name of the element focused after it. */
  const focusedAfter = (key: string): string | null | undefined => {
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return document.activeElement?.getAttribute('aria-label');
  };

  it('skips native and ARIA disabled actions in both arrow directions, wrapping at the ends', () => {
    const wrapper = dial();
    (wrapper.get('[aria-label=First]').element as HTMLElement).focus();
    expect(focusedAfter('ArrowUp')).toBe('Last');
    expect(focusedAfter('ArrowUp')).toBe('First');
    expect(focusedAfter('ArrowDown')).toBe('Last');
  });

  it.each([
    { direction: 'up', pageDirection: 'ltr', away: 'ArrowUp', back: 'ArrowDown', idle: 'ArrowLeft' },
    { direction: 'down', pageDirection: 'ltr', away: 'ArrowDown', back: 'ArrowUp', idle: 'ArrowRight' },
    { direction: 'start', pageDirection: 'ltr', away: 'ArrowLeft', back: 'ArrowRight', idle: 'ArrowUp' },
    { direction: 'end', pageDirection: 'ltr', away: 'ArrowRight', back: 'ArrowLeft', idle: 'ArrowDown' },
    { direction: 'start', pageDirection: 'rtl', away: 'ArrowRight', back: 'ArrowLeft', idle: 'ArrowUp' },
    { direction: 'end', pageDirection: 'rtl', away: 'ArrowLeft', back: 'ArrowRight', idle: 'ArrowDown' },
  ])(
    'walks a dial fanned to the $direction on a $pageDirection page with the arrows that follow the fan',
    ({ direction, pageDirection, away, back, idle }) => {
      const wrapper = mount(SpeedDialGroup, {
        props: { defaultOpen: true, direction: direction as SpeedDialGroupDirection },
        attrs: { style: { direction: pageDirection } },
        slots: {
          default: () => [
            h(SpeedDialGroupTrigger),
            ...['One', 'Two', 'Three'].map((name) => h(SpeedDialGroupAction, { 'aria-label': name })),
          ],
        },
        attachTo: document.body,
      });
      (wrapper.get('[aria-haspopup=menu]').element as HTMLElement).focus();
      expect(focusedAfter(away)).toBe('One');
      expect(focusedAfter(away)).toBe('Two');
      expect(focusedAfter(back)).toBe('One');
      expect(focusedAfter(idle)).toBe('One');
      const isHorizontal = direction === 'start' || direction === 'end';
      expect(wrapper.get('[role=menu]').attributes('aria-orientation')).toBe(isHorizontal ? 'horizontal' : undefined);
    },
  );

  it('names its menu by the trigger, by the id the caller gives it too', async () => {
    const wrapper = dial();
    await settle();
    const trigger = wrapper.get('[aria-haspopup=menu]');
    expect(trigger.attributes('id')).toBeTruthy();
    expect(wrapper.get('[role=menu]').attributes('aria-labelledby')).toBe(trigger.attributes('id'));

    const named = mount(SpeedDialGroup, {
      props: { defaultOpen: true },
      slots: { default: () => [h(SpeedDialGroupTrigger, { id: 'create' })] },
      attachTo: document.body,
    });
    await settle();
    expect(named.get('[aria-haspopup=menu]').attributes('id')).toBe('create');
    expect(named.get('[role=menu]').attributes('aria-labelledby')).toBe('create');
  });

  it('does not reclaim focus from a new target after closing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    const wrapper = dial();
    const first = wrapper.get('[aria-label=First]');
    (first.element as HTMLElement).focus();
    await first.trigger('click');
    const next = document.createElement('button');
    document.body.append(next);
    next.focus();
    await settle();
    await vi.runAllTimersAsync();
    expect(document.activeElement).toBe(next);
  });
  it('restores focus after a controlled close and ignores exit-animation clicks', async () => {
    const open = ref(true);
    const selected = vi.fn();
    const clicked = vi.fn();
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            SpeedDialGroup,
            {
              open: open.value,
              'onUpdate:open': (value) => {
                open.value = value;
              },
            },
            () => [
              h(SpeedDialGroupTrigger),
              h(SpeedDialGroupAction, { 'aria-label': 'Action', onSelect: selected, onClick: clicked }),
            ],
          ),
      }),
      { attachTo: document.body },
    );
    const action = wrapper.get('[role=menuitem]');
    (action.element as HTMLElement).focus();
    open.value = false;
    await nextTick();
    expect(document.activeElement).toBe(wrapper.get('[aria-haspopup=menu]').element);
    await action.trigger('click');
    expect(selected).not.toHaveBeenCalled();
    expect(clicked).not.toHaveBeenCalled();
  });
  it('leaves caller-cancelled and composing arrows untouched', async () => {
    const wrapper = dial();
    const action = wrapper.get('[role=menuitem]');
    (action.element as HTMLElement).focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    event.preventDefault();
    action.element.dispatchEvent(event);
    expect(document.activeElement).toBe(action.element);
    await action.trigger('keydown', { key: 'ArrowDown', isComposing: true });
    expect(document.activeElement).toBe(action.element);
  });
});

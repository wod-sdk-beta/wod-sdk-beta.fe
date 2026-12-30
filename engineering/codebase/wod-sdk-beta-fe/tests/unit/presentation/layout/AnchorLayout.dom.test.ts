import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { AbsolutePositionPreset } from '@src/foundation/styles';
import { AnchorLayout, AnchorLayoutAppearOn, AnchorLayoutTransition } from '@src/presentation/layout';

function render(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  return mount(AnchorLayout, {
    props: { asChild: false, ...props },
    attrs,
    slots: { default: () => 'pin' },
    attachTo: document.body,
  });
}

/** The rendered overlay box. */
function box(wrapper: ReturnType<typeof render>): HTMLElement {
  return wrapper.get('div').element;
}

describe('AnchorLayout', () => {
  it('pins to the top-right corner, visible and without a transition, by default', () => {
    const element = box(render());
    expect([...element.classList]).toEqual(
      expect.arrayContaining(['absolute', 'top-[var(--ui-overlay-inset,0.5rem)]']),
    );
    expect([...element.classList]).not.toContain('opacity-0');
    expect(element.style.zIndex).toBe('10');
  });

  it('names its anchors by the reading direction and places each with logical classes', () => {
    const inset = '[var(--ui-overlay-inset,0.5rem)]';
    const pins: Record<AbsolutePositionPreset, Array<string>> = {
      'top-end': [`top-${inset}`, `end-${inset}`],
      'top-start': [`top-${inset}`, `start-${inset}`],
      'bottom-end': [`bottom-${inset}`, `end-${inset}`],
      'bottom-start': [`bottom-${inset}`, `start-${inset}`],
      top: [`top-${inset}`, 'left-1/2', '-translate-x-1/2'],
      bottom: [`bottom-${inset}`, 'left-1/2', '-translate-x-1/2'],
      start: [`start-${inset}`, 'top-1/2', '-translate-y-1/2'],
      end: [`end-${inset}`, 'top-1/2', '-translate-y-1/2'],
      center: ['top-1/2', 'left-1/2', '-translate-x-1/2', '-translate-y-1/2'],
    };
    expect(Object.values(AbsolutePositionPreset).sort()).toEqual(Object.keys(pins).sort());

    for (const [position, classes] of Object.entries(pins)) {
      expect([...box(render({ position })).classList], position).toEqual(expect.arrayContaining(classes));
    }
  });

  it('takes a raw inset object as the position, and lets its own declarations win over the caller style', () => {
    const insets = { top: 4, bottom: '2%', start: '10%', end: 6 };
    const { style } = box(render({ position: insets }, { style: 'z-index: 99; color: red' }));
    expect([style.top, style.bottom]).toEqual(['4px', '2%']);
    expect([style.insetInlineStart, style.insetInlineEnd]).toEqual(['10%', '6px']);
    expect(style.zIndex).toBe('10');
    expect(style.color).toBe('red');
  });

  it('takes one duration for both ways, or enter and exit apart, in ms', () => {
    const timing = (value: unknown): Array<string> => {
      const { style } = box(render({ transitionDurationMs: value }));
      return [style.getPropertyValue('--ui-overlay-enter'), style.getPropertyValue('--ui-overlay-exit')];
    };
    expect(timing(undefined)).toEqual(['200ms', '200ms']);
    expect(timing(80)).toEqual(['80ms', '80ms']);
    expect(timing({ enter: 120 })).toEqual(['120ms', '200ms']);
  });

  it('names what reveals it and how it moves in camelCase', () => {
    expect(Object.values(AnchorLayoutAppearOn)).toEqual(['always', 'hover', 'focusWithin']);
    expect(Object.values(AnchorLayoutTransition)).toEqual([
      'none',
      'fade',
      'fadeScale',
      'fadeSlideUp',
      'fadeSlideDown',
      'fadeSlideLeft',
      'fadeSlideRight',
    ]);

    const classes = [...box(render({ appearOn: 'focusWithin', transition: 'fadeScale' })).classList];
    expect(classes).toEqual(expect.arrayContaining(['opacity-0', 'group-focus-within:opacity-100', 'scale-95']));
    expect(classes).not.toContain('group-hover:opacity-100');
  });

  it('mounts only while open, and fades unless told otherwise', async () => {
    const wrapper = render({ isOpen: false });
    expect(document.body.textContent).not.toContain('pin');

    await wrapper.setProps({ isOpen: true });
    await nextTick();
    const pinned = document.body.querySelector<HTMLElement>('[data-state]')!;
    expect(pinned.textContent).toBe('pin');
    expect(pinned.dataset.state).toBe('open');
    expect(pinned.classList).toContain('transition-opacity');
  });
});

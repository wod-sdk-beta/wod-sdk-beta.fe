import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, shallowRef } from 'vue';
import { SwipeActionsLayout } from '@src/presentation/layout';

/* The gesture rules; what a real mouse and finger do to them is in `LayoutGestures.browser.test.ts`. */

function mountRow(props: Record<string, unknown> = {}): VueWrapper {
  return mount(SwipeActionsLayout, {
    props,
    slots: { default: () => h('p', 'Message'), end: () => h('button', { type: 'button' }, 'Archive') },
    attachTo: document.body,
  });
}

const offsetOf = (row: VueWrapper): string => row.get('p').element.parentElement!.style.transform;

/** Drags the row by one pointer from x 300. */
async function drag(row: VueWrapper, to: number, press: PointerEventInit = {}): Promise<void> {
  const body = row.get('p');
  await body.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 300, ...press });
  await body.trigger('pointermove', { pointerId: 1, clientX: to });
  await body.trigger('pointerup', { pointerId: 1, clientX: to });
}

describe('SwipeActionsLayout gesture', () => {
  it('snaps open past the threshold and back before it', async () => {
    const row = mountRow({ actionWidth: 80, threshold: 60 });
    await drag(row, 250);
    expect(offsetOf(row)).toBe('translateX(0px)');
    await drag(row, 230);
    expect(offsetOf(row)).toBe('translateX(-80px)');
  });

  it('opens a side narrower than the threshold when it is dragged all the way', async () => {
    const row = mountRow({ actionWidth: 40, threshold: 60 });
    await drag(row, 200);
    expect(offsetOf(row)).toBe('translateX(-40px)');
  });

  it('ignores the right mouse button and a second finger', async () => {
    const row = mountRow({ actionWidth: 80 });
    await drag(row, 200, { button: 2 });
    expect(offsetOf(row)).toBe('translateX(0px)');
    const body = row.get('p');
    await body.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 300 });
    await body.trigger('pointerdown', { pointerId: 2, button: 0, clientX: 100 });
    await body.trigger('pointermove', { pointerId: 2, clientX: 0 });
    expect(offsetOf(row)).toBe('translateX(0px)');
    await body.trigger('pointermove', { pointerId: 1, clientX: 270 });
    expect(offsetOf(row)).toBe('translateX(-30px)');
  });

  it('settles a drag that is disabled halfway', async () => {
    const row = mountRow({ actionWidth: 80 });
    const body = row.get('p');
    await body.trigger('pointerdown', { pointerId: 1, button: 0, clientX: 300 });
    await body.trigger('pointermove', { pointerId: 1, clientX: 230 });
    await row.setProps({ isDisabled: true });
    await body.trigger('pointermove', { pointerId: 1, clientX: 300 });
    await body.trigger('pointerup', { pointerId: 1, clientX: 300 });
    expect(offsetOf(row)).toBe('translateX(-80px)');
  });

  it('shows a focused action while the gesture is off', async () => {
    const row = mountRow({ actionWidth: 80, isDisabled: true });
    row.get('button').element.focus();
    await nextTick();
    expect(offsetOf(row)).toBe('translateX(-80px)');
  });

  it('opens a side whose actions arrive after the mount', async () => {
    const hasActions = shallowRef(false);
    const row = mount(
      () =>
        h(
          SwipeActionsLayout,
          { actionWidth: 80 },
          {
            default: () => h('p', 'Message'),
            ...(hasActions.value ? { end: () => h('button', { type: 'button' }, 'Archive') } : {}),
          },
        ),
      { attachTo: document.body },
    );
    await drag(row, 200);
    expect(offsetOf(row), 'no side to open yet').toBe('translateX(0px)');
    hasActions.value = true;
    await nextTick();
    await drag(row, 200);
    expect(offsetOf(row)).toBe('translateX(-80px)');
  });
});

describe('SwipeActionsLayout sides', () => {
  /** Mounts a row with one action on each side, in the given reading direction. */
  function mountSides(direction: 'ltr' | 'rtl'): VueWrapper {
    return mount(SwipeActionsLayout, {
      props: { actionWidth: 80 },
      attrs: { style: `direction: ${direction}` },
      slots: {
        default: () => h('p', 'Message'),
        start: () => h('button', { type: 'button', class: 'pin' }, 'Pin'),
        end: () => h('button', { type: 'button', class: 'archive' }, 'Archive'),
      },
      attachTo: document.body,
    });
  }

  it.each([
    ['ltr', 'translateX(80px)', 'translateX(-80px)'],
    ['rtl', 'translateX(-80px)', 'translateX(80px)'],
  ] as const)('puts each side where a %s row reads it', async (direction, start, end) => {
    const row = mountSides(direction);
    row.get<HTMLButtonElement>('.pin').element.focus();
    await nextTick();
    expect(offsetOf(row)).toBe(start);
    row.get<HTMLButtonElement>('.archive').element.focus();
    await nextTick();
    expect(offsetOf(row)).toBe(end);
    expect(row.get('.pin').element.parentElement!.classList).toContain('start-0');
    expect(row.get('.archive').element.parentElement!.classList).toContain('end-0');
  });

  it.each([
    ['ltr', 400, 'translateX(80px)'],
    ['rtl', 200, 'translateX(-80px)'],
  ] as const)('opens the start side of a %s row by a drag toward its end side', async (direction, to, offset) => {
    const row = mountSides(direction);
    await drag(row, to);
    expect(offsetOf(row)).toBe(offset);
  });
});

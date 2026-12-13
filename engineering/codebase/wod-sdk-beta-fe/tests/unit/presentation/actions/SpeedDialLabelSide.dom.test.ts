import { afterEach, describe, expect, it } from 'vitest';
import { h, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { DirectionProvider } from '@src/foundation/primitives';
import { SpeedDialGroup, SpeedDialGroupAction, SpeedDialGroupTrigger } from '@src/presentation/actions';

/*
 * The label pill of a speed-dial action sits on the inline side of its button, so it follows the writing direction:
 * `data-side` names the physical side the pill lands on, and the pill keeps its DOM place (before or after the button),
 * which the flex row mirrors by itself in RTL.
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function dial(dir: 'ltr' | 'rtl', direction: string): HTMLElement {
  wrapper = mount(
    () =>
      h(DirectionProvider as Component, { dir }, () =>
        h(SpeedDialGroup as Component, { defaultOpen: true, direction }, () => [
          h(SpeedDialGroupTrigger),
          h(SpeedDialGroupAction, { 'aria-label': 'Edit', tooltip: 'Edit' }),
        ]),
      ),
    { attachTo: document.body },
  );
  return document.querySelector<HTMLElement>('li[data-side]')!;
}

const order = (item: HTMLElement): string[] => [...item.children].map((child) => child.tagName);

describe('SpeedDialGroupAction tooltip side', () => {
  it.each([
    ['ltr', 'start', 'right', ['BUTTON', 'SPAN']],
    ['rtl', 'start', 'left', ['BUTTON', 'SPAN']],
    ['ltr', 'end', 'left', ['SPAN', 'BUTTON']],
    ['rtl', 'end', 'right', ['SPAN', 'BUTTON']],
    ['ltr', 'up', 'right', ['BUTTON', 'SPAN']],
    ['rtl', 'up', 'left', ['BUTTON', 'SPAN']],
    ['ltr', 'down', 'right', ['BUTTON', 'SPAN']],
    ['rtl', 'down', 'left', ['BUTTON', 'SPAN']],
  ] as const)('tooltip side follows the writing direction: %s %s -> %s', (dir, direction, side, expectedOrder) => {
    const item = dial(dir, direction);
    expect(item.getAttribute('data-side')).toBe(side);
    expect(order(item)).toEqual(expectedOrder);
  });
});

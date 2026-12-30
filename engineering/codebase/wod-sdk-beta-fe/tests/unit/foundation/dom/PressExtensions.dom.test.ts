import { describe, expect, it } from 'vitest';
import { PressExtensions } from '@src/foundation/dom';

const click = (init: MouseEventInit = {}) => new MouseEvent('click', { cancelable: true, ...init });

describe('PressExtensions.isPlainClick', () => {
  it('accepts a left click with no key held', () => {
    expect(PressExtensions.isPlainClick(click())).toBe(true);
  });

  it.each([{ button: 1 }, { button: 2 }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }])(
    'leaves %o to the browser',
    (init) => {
      expect(PressExtensions.isPlainClick(click(init))).toBe(false);
    },
  );

  it('refuses a click another handler has taken', () => {
    const taken = click();
    taken.preventDefault();

    expect(PressExtensions.isPlainClick(taken)).toBe(false);
  });
});

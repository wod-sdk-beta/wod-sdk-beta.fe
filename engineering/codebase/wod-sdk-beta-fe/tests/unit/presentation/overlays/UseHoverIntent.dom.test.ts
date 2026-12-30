import { describe, expect, it, vi } from 'vitest';
import { isHoldingFocus } from '@src/presentation/overlays/UseHoverIntent';

/** Focuses a trigger the browser draws no focus ring on, as a press leaves it, and returns the event. */
function pressedFocus(): FocusEvent {
  const trigger = document.body.appendChild(document.createElement('button'));
  let received: FocusEvent | undefined;
  trigger.addEventListener('focus', (event) => (received = event));
  vi.spyOn(trigger, 'matches').mockImplementation((selector) => selector !== ':focus-visible');
  trigger.focus();
  return received!;
}

describe('isHoldingFocus', () => {
  it('lets the pointer alone hold the panel after a mouse press', () => {
    expect(isHoldingFocus(pressedFocus(), 'mouse')).toBe(false);
  });

  it('counts the focus a tap leaves, since a touch has no hover', () => {
    expect(isHoldingFocus(pressedFocus(), 'touch')).toBe(true);
  });

  it('counts a focus event sent to an element that does not hold focus, as a list row that only looks focused', () => {
    const row = document.body.appendChild(document.createElement('div'));
    let received: FocusEvent | undefined;
    row.addEventListener('focus', (event) => (received = event));
    row.dispatchEvent(new FocusEvent('focus'));
    expect(isHoldingFocus(received!, 'mouse')).toBe(true);
  });
});

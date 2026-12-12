import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { CurrencyInput, PercentInput } from '@src/presentation/forms';
import { mountHost, unmountAfterEach } from '../../../support/ReadOnlyHarness';

/*
 * FE3-05 measured: the currency symbol, the percent sign and the steppers are drawn INSIDE the input's border box, and
 * the typed text is padded clear of them. The dom test only reads the `pl-7` / `pr-16` classes; this one reads where
 * the pixels land, so a padding class that Tailwind never emitted, or one on the wrong element, goes red.
 */

unmountAfterEach();

const Tolerance = 0.5;

function isInside(inner: DOMRect, outer: DOMRect): boolean {
  return (
    inner.left >= outer.left - Tolerance &&
    inner.right <= outer.right + Tolerance &&
    inner.top >= outer.top - Tolerance &&
    inner.bottom <= outer.bottom + Tolerance
  );
}

async function mountOne(control: typeof CurrencyInput | typeof PercentInput): Promise<HTMLElement> {
  return mountHost(() => h('div', { style: 'width: 280px; padding: 16px' }, [h(control)]));
}

describe('CurrencyInput', () => {
  it('draws the symbol and the steppers inside the input box, with the text starting after the symbol', async () => {
    const host = await mountOne(CurrencyInput);
    const input = host.querySelector('input')!;
    const box = input.getBoundingClientRect();
    const symbol = host.querySelector<HTMLElement>('span.pointer-events-none')!;
    const steppers = Array.from(host.querySelectorAll('button'));

    expect(symbol.textContent?.trim()).not.toBe('');
    expect(isInside(symbol.getBoundingClientRect(), box)).toBe(true);
    expect(steppers).toHaveLength(2);
    for (const stepper of steppers) expect(isInside(stepper.getBoundingClientRect(), box)).toBe(true);

    /* The first character of the value starts to the right of the symbol, not underneath it. */
    const textStart =
      box.left + parseFloat(getComputedStyle(input).paddingLeft) + parseFloat(getComputedStyle(input).borderLeftWidth);
    expect(textStart).toBeGreaterThanOrEqual(symbol.getBoundingClientRect().right - Tolerance);
  });
});

describe('PercentInput', () => {
  it('draws the percent sign and the steppers inside the input box, with the text ending before them', async () => {
    const host = await mountOne(PercentInput);
    const input = host.querySelector('input')!;
    const box = input.getBoundingClientRect();
    const sign = host.querySelector<HTMLElement>('span.pointer-events-none')!;
    const steppers = Array.from(host.querySelectorAll('button'));

    expect(sign.textContent?.trim()).toBe('%');
    expect(isInside(sign.getBoundingClientRect(), box)).toBe(true);
    expect(steppers).toHaveLength(2);
    for (const stepper of steppers) expect(isInside(stepper.getBoundingClientRect(), box)).toBe(true);

    /* The sign sits left of the steppers, and the text area ends where the sign begins. */
    const signBox = sign.getBoundingClientRect();
    for (const stepper of steppers)
      expect(signBox.right).toBeLessThanOrEqual(stepper.getBoundingClientRect().left + Tolerance);
    const textEnd =
      box.right -
      parseFloat(getComputedStyle(input).paddingRight) -
      parseFloat(getComputedStyle(input).borderRightWidth);
    expect(textEnd).toBeLessThanOrEqual(signBox.left + Tolerance);
  });
});

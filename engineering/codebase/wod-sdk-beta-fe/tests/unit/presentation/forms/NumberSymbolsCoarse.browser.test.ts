import { afterAll, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { page } from 'vitest/browser';
import { PercentInput } from '@src/presentation/forms';
import { canEmulateCoarsePointer, useCoarsePointer, useFinePointer } from '../../../support/CoarsePointer';
import { mountHost, unmountAfterEach } from '../../../support/ReadOnlyHarness';

/*
 * FE3-05 on a touch screen: the stepper strip is wider there (the buttons spread out for the finger), so the percent
 * sign and the text padding move with it. Chromium only: the other engines cannot make a finger the primary pointer.
 */

unmountAfterEach();

const Tolerance = 0.5;

afterAll(async () => {
  await page.viewport(414, 896);
  if (canEmulateCoarsePointer) await useFinePointer();
});

describe.skipIf(!canEmulateCoarsePointer)('PercentInput with a finger as the primary pointer', () => {
  it('keeps the percent sign clear of the spread-out steppers, and the text clear of the sign', async () => {
    await useCoarsePointer();
    expect(matchMedia('(pointer: coarse)').matches).toBe(true);

    const host = await mountHost(() => h('div', { style: 'width: 280px; padding: 16px' }, [h(PercentInput)]));
    const input = host.querySelector('input')!;
    const box = input.getBoundingClientRect();
    const sign = host.querySelector<HTMLElement>('span.pointer-events-none')!.getBoundingClientRect();
    const steppers = Array.from(host.querySelectorAll('button')).map((button) => button.getBoundingClientRect());

    expect(steppers).toHaveLength(2);
    for (const stepper of steppers) {
      expect(stepper.left).toBeGreaterThanOrEqual(box.left - Tolerance);
      expect(stepper.right).toBeLessThanOrEqual(box.right + Tolerance);
      expect(sign.right).toBeLessThanOrEqual(stepper.left + Tolerance);
    }
    const textEnd =
      box.right -
      parseFloat(getComputedStyle(input).paddingRight) -
      parseFloat(getComputedStyle(input).borderRightWidth);
    expect(textEnd).toBeLessThanOrEqual(sign.left + Tolerance);
  });
});

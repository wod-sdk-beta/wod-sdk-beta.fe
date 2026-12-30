import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { h, nextTick, type Component } from 'vue';
import { Size } from '@src/foundation/styles';
import { CheckboxInput } from '@src/presentation/forms/checkboxInput';
import { RadioField } from '@src/presentation/forms/radioField';
import { RadioGroup } from '@src/presentation/forms/radioGroup';
import { RatingPicker } from '@src/presentation/forms/ratingPicker';
import { SwitchInput } from '@src/presentation/forms/switchInput';
import { ToggleGroup } from '@src/presentation/forms/toggleGroup';
import { Drawer, DrawerContent, DrawerTitle } from '@src/presentation/overlays/drawer';
import {
  bg,
  cursorOf,
  itOutsideForcedColors,
  mountHost,
  mountPair,
  stopTransitions,
  tabTo,
  tokenColor,
  unmountAfterEach,
} from '../../../support/ReadOnlyHarness';

/*
 * What only a real engine shows of the choice inputs: the read-only look, the drawn sizes, a radio pick in a bottom
 * sheet (focus scope, scroll lock and hit testing included), a rating cleared by a press, and right-to-left layouts.
 */

unmountAfterEach();

const inputsOf = (host: HTMLElement): Array<HTMLInputElement> => [...host.querySelectorAll('input')];
/** The drawn box or track, which follows the native input it covers. */
const faceOf = (input: HTMLInputElement): Element => input.nextElementSibling!;

describe.each<[string, Component, boolean, string]>([
  ['CheckboxInput ticked', CheckboxInput, true, '--color-muted'],
  ['CheckboxInput clear', CheckboxInput, false, '--color-muted'],
  ['SwitchInput on', SwitchInput, true, '--color-muted-foreground'],
  ['SwitchInput off', SwitchInput, false, '--color-muted'],
])('%s, read-only', (_name, component, isChecked, fill) => {
  itOutsideForcedColors('takes the read-only fill and the default cursor, and keeps the focus', async () => {
    stopTransitions();
    const host = await mountPair(() => h(component, { defaultValue: isChecked }));
    const [normal, readOnly] = inputsOf(host) as [HTMLInputElement, HTMLInputElement];

    expect(bg(faceOf(readOnly))).toBe(tokenColor(host, 'background-color', fill));
    expect(bg(faceOf(readOnly))).not.toBe(bg(faceOf(normal)));
    expect(cursorOf(readOnly)).toBe('default');
    expect(cursorOf(normal)).toBe('pointer');

    await tabTo(readOnly);
    await userEvent.keyboard(' ');
    expect(readOnly.checked).toBe(isChecked);
  });
});

describe('RadioGroup in a bottom sheet', () => {
  it('moves its pick to the tapped option', async () => {
    await page.viewport(390, 844);
    const picks: Array<unknown> = [];
    await mountHost(() =>
      h(Drawer, { open: true, side: 'bottom' }, () =>
        h(DrawerContent, null, () => [
          h(DrawerTitle, null, () => 'Plan'),
          h(
            RadioGroup,
            { label: 'Plan', defaultValue: 'free', 'onUpdate:modelValue': (value: unknown) => picks.push(value) },
            () => [h(RadioField, { value: 'free', label: 'Free' }), h(RadioField, { value: 'pro', label: 'Pro' })],
          ),
        ]),
      ),
    );
    await expect.poll(() => document.querySelector('[role=dialog]')?.getAttribute('data-state')).toBe('open');
    for (const animation of document.getAnimations()) animation.finish();

    await userEvent.click(page.getByText('Pro'));
    await nextTick();

    const radios = [...document.querySelectorAll<HTMLInputElement>('[role=dialog] input[type=radio]')];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    expect(picks).toEqual(['pro']);
    await page.viewport(414, 896);
  });
});

describe('an attached ToggleGroup', () => {
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C' },
  ];

  /** Whether each button's left and right corners are round. */
  function cornersOf(host: HTMLElement): Array<[boolean, boolean]> {
    return [...host.querySelectorAll('button')].map((button) => {
      const style = getComputedStyle(button);
      return [style.borderTopLeftRadius !== '0px', style.borderTopRightRadius !== '0px'];
    });
  }

  const mountRow = (props: Record<string, unknown>, dir = 'ltr'): Promise<HTMLElement> =>
    mountHost(() => h('div', { dir }, [h(ToggleGroup as Component, { options, 'aria-label': 'Letters', ...props })]));

  it.each([false, true])('rounds the outer corners of its end buttons alone, read-only %s', async (isReadOnly) => {
    expect(cornersOf(await mountRow({ isReadOnly }))).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ]);
  });

  it('mirrors its corners right to left and keeps its borders joined', async () => {
    const host = await mountRow({ itemVariant: 'outline' }, 'rtl');
    expect(cornersOf(host)).toEqual([
      [false, true],
      [false, false],
      [true, false],
    ]);
    const boxes = [...host.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
    expect(boxes[0]!.left).toBeCloseTo(boxes[1]!.right - 1, 1);
    expect(boxes[1]!.left).toBeCloseTo(boxes[2]!.right - 1, 1);
  });
});

describe('SwitchInput', () => {
  it.each(['ltr', 'rtl'])('keeps its thumb in the track at both ends, %s', async (dir) => {
    stopTransitions();
    for (const size of [Size.Sm, Size.Md, Size.Lg] as const) {
      const host = await mountHost(() =>
        h('div', { dir }, [h(SwitchInput, { size }), h(SwitchInput, { size, defaultValue: true })]),
      );
      const [off, on] = inputsOf(host).map((input) => {
        const track = faceOf(input).getBoundingClientRect();
        const thumb = faceOf(input).firstElementChild!.getBoundingClientRect();
        expect(thumb.left).toBeGreaterThanOrEqual(track.left);
        expect(thumb.right).toBeLessThanOrEqual(track.right);
        return thumb.left - track.left;
      });
      if (dir === 'rtl') expect(on!).toBeLessThan(off!);
      else expect(on!).toBeGreaterThan(off!);
    }
  });
});

describe('CheckboxInput', () => {
  it('draws one box per size step', async () => {
    const steps = [Size.Xs, Size.Sm, Size.Md, Size.Lg, Size.Xl] as const;
    const host = await mountHost(() =>
      h(
        'div',
        steps.map((size) => h(CheckboxInput, { size })),
      ),
    );
    const boxes = inputsOf(host).map((input) => faceOf(input).getBoundingClientRect());
    expect(boxes.map((box) => [box.width, box.height])).toEqual([14, 16, 20, 24, 28].map((side) => [side, side]));
  });
});

describe('RatingPicker in a form', () => {
  it('submits nothing once a press clears it, and takes the same mark again', async () => {
    const host = await mountHost(() => h('form', [h(RatingPicker, { name: 'stars', defaultValue: 4 })]));
    const submitted = (): FormDataEntryValue | null => new FormData(host as HTMLFormElement).get('stars');
    const fourth = host.querySelectorAll('label')[3]!;

    await userEvent.click(fourth);
    await nextTick();
    expect(submitted()).toBeNull();
    expect(document.activeElement).toBe(fourth.control);

    await userEvent.click(fourth);
    await nextTick();
    expect(submitted()).toBe('4');
  });
});

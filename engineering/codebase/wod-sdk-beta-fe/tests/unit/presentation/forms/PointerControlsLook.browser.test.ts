import { describe, expect, it } from 'vitest';
import { h, type Component, type VNode } from 'vue';
import { ColorArea } from '@src/presentation/forms/colorArea';
import { ColorSliderInput } from '@src/presentation/forms/colorSliderInput';
import { ColorWheelInput } from '@src/presentation/forms/colorWheelInput';
import { GradientPicker } from '@src/presentation/forms/gradientPicker';
import { KnobInput } from '@src/presentation/forms/knobInput';
import { PointInput } from '@src/presentation/forms/pointInput';
import { RangeSliderInput } from '@src/presentation/forms/rangeSliderInput';
import {
  cursorOf,
  isForcedColors,
  mountHost,
  mountPair,
  tabTo,
  tokenColor,
  unmountAfterEach,
} from '../../../support/ReadOnlyHarness';

/*
 * The pointer controls have no field surface to mute, so their read-only look is the handle, the cursor and the focus
 * ring; and each takes `touch-action: none`, or a finger scrolls the page instead of dragging.
 */

unmountAfterEach();

interface LookCase {
  /** Selects the element that carries the cursor; the normal one comes first, the read-only one second. */
  readonly surface: string;
  /** Reads the colour that mutes while read-only, from the surface. */
  readonly muted: (surface: HTMLElement) => string;
}

const handleBorder = (selector: string) => (surface: HTMLElement) =>
  getComputedStyle(surface.querySelector(selector) ?? surface.nextElementSibling!).borderTopColor;

const Cases: ReadonlyArray<[string, Component, LookCase]> = [
  ['RangeSliderInput', RangeSliderInput, { surface: '[role=group]', muted: handleBorder('[role=slider]') }],
  ['KnobInput', KnobInput, { surface: '[role=slider]', muted: (surface) => getComputedStyle(surface).color }],
  ['ColorSliderInput', ColorSliderInput, { surface: '[role=slider]', muted: handleBorder('[aria-hidden=true]') }],
  ['ColorArea', ColorArea, { surface: '[role=group]', muted: handleBorder('[aria-hidden=true]') }],
  ['ColorWheelInput', ColorWheelInput, { surface: '[role=slider]', muted: handleBorder('div:nth-child(2)') }],
  [
    'PointInput',
    PointInput,
    {
      surface: '[role=slider]',
      muted: (surface) => getComputedStyle(surface.querySelector('[aria-hidden=true]')!).backgroundColor,
    },
  ],
];

describe.each(Cases)('read-only %s', (_name, component, { surface, muted }) => {
  async function pick(): Promise<{ normal: HTMLElement; readOnly: HTMLElement; root: HTMLElement }> {
    const root = await mountPair((): VNode => h(component));
    const [normal, readOnly] = Array.from(root.querySelectorAll<HTMLElement>(surface));
    return { normal: normal!, readOnly: readOnly!, root };
  }

  it('takes the default cursor', async () => {
    const { readOnly } = await pick();
    expect(cursorOf(readOnly)).toBe('default');
  });

  it.skipIf(isForcedColors)('mutes its handle', async () => {
    const { normal, readOnly, root } = await pick();
    expect(muted(readOnly)).toBe(tokenColor(root, 'color', '--color-muted-foreground'));
    expect(muted(normal)).not.toBe(muted(readOnly));
  });
});

describe('touch dragging', () => {
  it.each([
    ['RangeSliderInput', RangeSliderInput, '[role=group]'],
    ['KnobInput', KnobInput, '[role=slider]'],
    ['ColorSliderInput', ColorSliderInput, '[role=slider]'],
    ['ColorArea', ColorArea, '[role=group]'],
    ['ColorWheelInput', ColorWheelInput, '[role=slider]'],
    ['PointInput', PointInput, '[role=slider]'],
  ] as ReadonlyArray<[string, Component, string]>)('%s keeps a finger from scrolling', async (_name, component, at) => {
    const root = await mountHost(() => h('div', [h(component)]));
    expect(getComputedStyle(root.querySelector(at)!).touchAction).toBe('none');
  });
});

describe('ColorWheelInput ring', () => {
  it('cuts the ring out of its own layer, so the focus ring stays whole', async () => {
    const root = await mountHost(() => h('div', { style: 'padding: 16px' }, [h(ColorWheelInput)]));
    const wheel = root.querySelector<HTMLElement>('[role=slider]')!;
    expect(getComputedStyle(wheel).maskImage).toBe('none');
    expect(getComputedStyle(wheel.firstElementChild!).maskImage).toContain('radial-gradient');
    await tabTo(wheel);
    // Forced colours drop box shadows, so there the ring is the outline they repaint.
    const ring = getComputedStyle(wheel);
    expect(isForcedColors ? ring.outlineStyle : ring.boxShadow).not.toBe('none');
  });
});

describe('PointInput background', () => {
  it('draws an image whose URL holds spaces and parentheses', async () => {
    const root = await mountHost(() => h('div', [h(PointInput, { backgroundImage: '/maps/city (old) plan.png' })]));
    const image = getComputedStyle(root.querySelector('[role=slider]')!).backgroundImage;
    expect(decodeURIComponent(image)).toContain('city (old) plan.png');
  });
});

describe('GradientPicker rows', () => {
  it('leaves the row to the hex field, beside narrow number fields', async () => {
    const root = await mountHost(() => h('div', { style: 'width: 360px' }, [h(GradientPicker)]));
    const width = (selector: string): number => root.querySelector(selector)!.getBoundingClientRect().width;
    expect(width('li input[type=number]')).toBe(64);
    expect(width('label input[type=number]')).toBe(80);
    expect(width('li input[type=text]')).toBeGreaterThan(100);
  });
});

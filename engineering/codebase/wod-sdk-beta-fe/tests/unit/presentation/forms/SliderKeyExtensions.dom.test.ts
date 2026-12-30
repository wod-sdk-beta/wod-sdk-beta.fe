import { describe, expect, it } from 'vitest';
import { SliderKeyExtensions } from '@src/presentation/forms/SliderKeyExtensions';

const slider = { value: 50, min: 0, max: 100, step: 1, largeStep: 10 };

describe('SliderKeyExtensions.next', () => {
  it.each([
    ['ArrowUp', 51],
    ['ArrowRight', 51],
    ['ArrowDown', 49],
    ['ArrowLeft', 49],
    ['PageUp', 60],
    ['PageDown', 40],
    ['Home', 0],
    ['End', 100],
    ['Enter', null],
    ['a', null],
  ])('%s leads to %s', (key, expected) => {
    expect(SliderKeyExtensions.next(key, slider)).toBe(expected);
  });

  it('swaps the left and right arrows right to left, and leaves the rest', () => {
    const rtl = { ...slider, isRtl: true };
    expect(SliderKeyExtensions.next('ArrowRight', rtl)).toBe(49);
    expect(SliderKeyExtensions.next('ArrowLeft', rtl)).toBe(51);
    expect(SliderKeyExtensions.next('ArrowUp', rtl)).toBe(51);
    expect(SliderKeyExtensions.next('Home', rtl)).toBe(0);
  });

  it('moves an arrow by the large step while Shift is held', () => {
    expect(SliderKeyExtensions.next('ArrowUp', { ...slider, isShift: true })).toBe(60);
    expect(SliderKeyExtensions.next('ArrowLeft', { ...slider, isShift: true })).toBe(40);
  });

  it('leaves the bounds to the caller, so a hue can wrap', () => {
    expect(SliderKeyExtensions.next('ArrowUp', { ...slider, value: 100 })).toBe(101);
    expect(SliderKeyExtensions.next('PageDown', { ...slider, value: 5 })).toBe(-5);
  });
});

describe('SliderKeyExtensions.moves', () => {
  it('names the keys that move a slider, and no other', () => {
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'])
      expect(SliderKeyExtensions.moves(key), key).toBe(true);
    for (const key of ['Tab', 'Enter', ' ', 'a']) expect(SliderKeyExtensions.moves(key), key).toBe(false);
  });
});

describe('SliderKeyExtensions.largeStepOf', () => {
  it('takes a tenth of the span on the step grid, or the asked step, never one finer than the grid', () => {
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 100, step: 1 })).toBe(10);
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 1, step: 0.01 })).toBeCloseTo(0.1);
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 10, step: 3 })).toBe(3);
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 100, step: 1 }, 25)).toBe(25);
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 100, step: 5 }, 0.1)).toBe(5);
    expect(SliderKeyExtensions.largeStepOf({ min: 0, max: 100, step: 1 }, Number.NaN)).toBe(10);
  });
});

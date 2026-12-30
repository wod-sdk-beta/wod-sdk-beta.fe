import { describe, expect, it } from 'vitest';
import { NumberExtensions } from '@src/foundation/numbers';

describe('NumberExtensions', () => {
  it.each([
    [5, 0, 10, 5],
    [-1, 0, 10, 0],
    [11, 0, 10, 10],
    [5, 10, 0, 0],
  ])('clamps %d into [%d, %d] as %d', (value, min, max, expected) => {
    expect(NumberExtensions.clamp(value, min, max)).toBe(expected);
  });

  it('keeps NaN visible instead of turning it into a bound', () => {
    expect(NumberExtensions.clamp(Number.NaN, 0, 1)).toBeNaN();
    expect(NumberExtensions.clampFraction(Number.NaN)).toBeNaN();
  });

  it.each([
    [-0.5, 0],
    [0.4, 0.4],
    [1.5, 1],
  ])('clamps the ratio %d as %d', (value, expected) => {
    expect(NumberExtensions.clampFraction(value)).toBe(expected);
  });

  it.each([
    [10, 0],
    [0.25, 2],
    [-1.5, 1],
    [1e-7, 7],
    [1.5e-7, 8],
    [1e21, 0],
  ])('counts the decimals of %d as %d', (value, expected) => {
    expect(NumberExtensions.decimalsOf(value)).toBe(expected);
  });

  it('rounds floating-point residue away', () => {
    expect(NumberExtensions.round(0.1 + 0.2, 1)).toBe(0.3);
    expect(NumberExtensions.round(5e-324, 324)).toBe(0);
  });

  it('rounds a small negative to 0 and never -0', () => {
    expect(NumberExtensions.round(-0.001, 2)).toBe(0);
    expect(NumberExtensions.snap(-0.2, { min: -1, max: 1, step: 0.5 })).toBe(0);
  });

  it.each([
    ['onto the step', 0.34, { min: 0, max: 1, step: 0.1 }, 0.3],
    ['without residue', 0.1 + 0.2, { min: 0, max: 1, step: 0.1 }, 0.3],
    ['from the lower bound', 4, { min: 1, max: 10, step: 2 }, 5],
    ['keeping the decimals of the lower bound', 1, { min: 0.25, max: 5, step: 1 }, 1.25],
    ['to the upper bound past the grid', 100, { min: 0, max: 10, step: 3 }, 10],
    ['to the lower bound', -4, { min: 0, max: 10, step: 3 }, 0],
    ['to the bounds alone without a usable step', 3.7, { min: 0, max: 3, step: 0 }, 3],
  ] as const)('snaps %s', (_name, value, grid, expected) => {
    expect(NumberExtensions.snap(value, grid)).toBe(expected);
  });
});

import { describe, expect, it } from 'vitest';
import { PillFitExtensions } from '@src/presentation/forms/pillSelect/UsePillFit';

const line = (available: number, pills: ReadonlyArray<number> = [30, 30, 30]) =>
  PillFitExtensions.countFitting({ pills, gap: 4, more: 20, available });

describe('PillFitExtensions.countFitting', () => {
  it('needs no +N pill while every pill fits, a sub-pixel overflow included', () => {
    expect(line(98)).toBeNull();
    expect(line(97.5)).toBeNull();
  });

  it('counts the pills that fit beside the +N one', () => {
    expect(line(97)).toBe(2);
    expect(line(88)).toBe(2);
    expect(line(87)).toBe(1);
    expect(line(53)).toBe(0);
  });

  it('stops at the first pill that does not fit, so the order holds', () => {
    expect(line(90, [30, 60, 10])).toBe(1);
  });
});

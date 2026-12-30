import { describe, expect, it, vi } from 'vitest';
import { computeFlipTransform, formatFlipTransform, isIdentityFlip, playFlip } from '@src/foundation/animation';

const box = (x: number, y: number, width = 100, height = 50) => ({ x, y, width, height });

describe('computeFlipTransform', () => {
  it('returns the offset and scale that put the new box back onto the old one', () => {
    expect(computeFlipTransform(box(10, 20, 200, 50), box(40, 5, 100, 100))).toEqual({
      translateX: -30,
      translateY: 15,
      scaleX: 2,
      scaleY: 0.5,
    });
  });

  it('gives the identity component for a zero-size or unreadable box', () => {
    expect(computeFlipTransform(box(0, 0), box(0, 0, 0, 0))).toEqual({
      translateX: 0,
      translateY: 0,
      scaleX: 1,
      scaleY: 1,
    });
    expect(isIdentityFlip(computeFlipTransform(box(Number.NaN, 0, Number.POSITIVE_INFINITY), box(5, 0)))).toBe(true);
  });
});

describe('playFlip', () => {
  it('measures nothing at `durationMs: 0`', () => {
    const measure = vi.fn();
    playFlip({ getBoundingClientRect: measure } as unknown as Element, box(0, 0), { durationMs: 0 });
    expect(measure).not.toHaveBeenCalled();
  });
});

describe('isIdentityFlip', () => {
  it('ignores sub-pixel noise and nothing larger', () => {
    expect(isIdentityFlip(computeFlipTransform(box(0.004, 0), box(0, 0)))).toBe(true);
    expect(isIdentityFlip(computeFlipTransform(box(0.5, 0), box(0, 0)))).toBe(false);
  });
});

describe('formatFlipTransform', () => {
  it('writes the translation before the scale, so it is not scaled too', () => {
    expect(formatFlipTransform({ translateX: 4, translateY: -2, scaleX: 2, scaleY: 1 })).toBe(
      'translate(4px, -2px) scale(2, 1)',
    );
  });
});

import { describe, expect, it } from 'vitest';
import {
  SwipeDirection,
  normalizeAngle,
  pinchRotation,
  pinchScale,
  pointerAngle,
  pointerCenter,
  pointerDistance,
  swipeDirection,
} from '@src/foundation/gestures';

/*
 * `unit` project (node). The pure gesture arithmetic, reached through the public `foundation/gestures` barrel on
 * purpose: these functions and `SwipeDirection` are the surface the MIGRATION rows tell consumers to switch to, and
 * nothing else in the package calls them, so a barrel line dropped by accident fails here instead of shipping.
 */

const origin = { x: 0, y: 0 };

describe('SwipeDirection', () => {
  it('is the four-value vocabulary a consumer switches on', () => {
    expect(SwipeDirection).toEqual({ Left: 'left', Right: 'right', Up: 'up', Down: 'down' });
  });
});

describe('swipeDirection', () => {
  it('resolves each axis-aligned displacement to its direction', () => {
    expect(swipeDirection(-10, 0)).toBe(SwipeDirection.Left);
    expect(swipeDirection(10, 0)).toBe(SwipeDirection.Right);
    expect(swipeDirection(0, -10)).toBe(SwipeDirection.Up);
    expect(swipeDirection(0, 10)).toBe(SwipeDirection.Down);
  });

  it('lets the dominant axis win on a skewed move', () => {
    expect(swipeDirection(3, -10)).toBe(SwipeDirection.Up);
    expect(swipeDirection(-3, 10)).toBe(SwipeDirection.Down);
    expect(swipeDirection(10, 3)).toBe(SwipeDirection.Right);
    expect(swipeDirection(-10, -3)).toBe(SwipeDirection.Left);
  });

  it('breaks an exact diagonal toward the horizontal axis', () => {
    expect(swipeDirection(5, 5)).toBe(SwipeDirection.Right);
    expect(swipeDirection(5, -5)).toBe(SwipeDirection.Right);
    expect(swipeDirection(-5, 5)).toBe(SwipeDirection.Left);
    expect(swipeDirection(-5, -5)).toBe(SwipeDirection.Left);
  });

  it('answers null for no movement and treats a non-finite delta as none', () => {
    expect(swipeDirection(0, 0)).toBeNull();
    expect(swipeDirection(Number.NaN, Number.NaN)).toBeNull();
    expect(swipeDirection(Number.POSITIVE_INFINITY, 0)).toBeNull();
    expect(swipeDirection(Number.NaN, 5)).toBe(SwipeDirection.Down);
  });
});

describe('pointerDistance', () => {
  it('measures the straight line between two points', () => {
    expect(pointerDistance(origin, { x: 3, y: 4 })).toBe(5);
    expect(pointerDistance({ x: 3, y: 4 }, origin)).toBe(5);
    expect(pointerDistance({ x: -1, y: -1 }, { x: 2, y: 3 })).toBe(5);
  });

  it('is zero for coincident points', () => {
    expect(pointerDistance(origin, origin)).toBe(0);
    expect(pointerDistance({ x: 7, y: -2 }, { x: 7, y: -2 })).toBe(0);
  });

  it('pointerDistance returns 0 for a non-finite coordinate', () => {
    expect(pointerDistance({ x: Number.NaN, y: Number.NaN }, { x: 3, y: 4 })).toBe(0);
    expect(pointerDistance({ x: 3, y: Number.NaN }, { x: 6, y: 8 })).toBe(0);
    expect(pointerDistance(origin, { x: Number.POSITIVE_INFINITY, y: 0 })).toBe(0);
    expect(pointerDistance({ x: 1, y: 1 }, { x: 4, y: Number.NEGATIVE_INFINITY })).toBe(0);
  });

  it('never reports NaN for a non-finite coordinate', () => {
    expect(Number.isFinite(pointerDistance({ x: Number.NaN, y: Number.NaN }, { x: 3, y: 4 }))).toBe(true);
    expect(Number.isFinite(pointerDistance(origin, { x: Number.POSITIVE_INFINITY, y: 0 }))).toBe(true);
  });
});

describe('pointerAngle', () => {
  it('measures clockwise from the positive x-axis, with y growing downward', () => {
    expect(pointerAngle(origin, { x: 10, y: 0 })).toBeCloseTo(0, 10);
    expect(pointerAngle(origin, { x: 0, y: 10 })).toBeCloseTo(90, 10);
    expect(pointerAngle(origin, { x: 0, y: -10 })).toBeCloseTo(-90, 10);
    expect(pointerAngle(origin, { x: 10, y: 10 })).toBeCloseTo(45, 10);
    expect(pointerAngle(origin, { x: -10, y: -10 })).toBeCloseTo(-135, 10);
  });

  it('reaches the +180 edge pointing left on a level line', () => {
    expect(pointerAngle(origin, { x: -10, y: 0 })).toBeCloseTo(180, 10);
    expect(pointerAngle({ x: 5, y: 5 }, { x: -5, y: 5 })).toBeCloseTo(180, 10);
  });

  it('is zero for coincident points rather than NaN', () => {
    expect(pointerAngle(origin, origin)).toBe(0);
    expect(pointerAngle({ x: 4, y: 4 }, { x: 4, y: 4 })).toBe(0);
  });

  it('depends on the direction of the line, not only its slope', () => {
    expect(pointerAngle({ x: 10, y: 0 }, origin)).toBeCloseTo(180, 10);
    expect(pointerAngle({ x: 0, y: 10 }, origin)).toBeCloseTo(-90, 10);
  });
});

describe('pointerCenter', () => {
  it('is the midpoint of the two points', () => {
    expect(pointerCenter(origin, { x: 10, y: 20 })).toEqual({ x: 5, y: 10 });
    expect(pointerCenter({ x: -4, y: 6 }, { x: 4, y: -6 })).toEqual({ x: 0, y: 0 });
    expect(pointerCenter({ x: 1, y: 1 }, { x: 2, y: 4 })).toEqual({ x: 1.5, y: 2.5 });
  });

  it('is the point itself when both points coincide', () => {
    expect(pointerCenter({ x: 7, y: 9 }, { x: 7, y: 9 })).toEqual({ x: 7, y: 9 });
  });

  it('treats a non-finite coordinate as zero', () => {
    expect(pointerCenter({ x: Number.NaN, y: 4 }, { x: 10, y: Number.POSITIVE_INFINITY })).toEqual({ x: 5, y: 2 });
  });
});

describe('pinchScale', () => {
  it('is the ratio of the current separation to the starting one', () => {
    expect(pinchScale(100, 100)).toBe(1);
    expect(pinchScale(100, 200)).toBe(2);
    expect(pinchScale(100, 50)).toBe(0.5);
    expect(pinchScale(100, 0)).toBe(0);
  });

  it('answers the identity scale when the start distance is zero', () => {
    expect(pinchScale(0, 0)).toBe(1);
    expect(pinchScale(0, 120)).toBe(1);
  });

  it('answers the identity scale for a negative or non-finite baseline', () => {
    expect(pinchScale(-5, 100)).toBe(1);
    expect(pinchScale(Number.NaN, 100)).toBe(1);
    expect(pinchScale(Number.POSITIVE_INFINITY, 100)).toBe(1);
  });

  it('collapses a non-finite current distance to zero scale instead of NaN', () => {
    expect(pinchScale(100, Number.NaN)).toBe(0);
    expect(pinchScale(100, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('normalizeAngle', () => {
  it('leaves an angle inside the turn unchanged', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(90)).toBe(90);
    expect(normalizeAngle(-90)).toBe(-90);
    expect(normalizeAngle(179)).toBe(179);
    expect(normalizeAngle(-179)).toBe(-179);
  });

  it('maps the +180 edge to -180 and keeps -180', () => {
    expect(normalizeAngle(180)).toBe(-180);
    expect(normalizeAngle(-180)).toBe(-180);
  });

  it('wraps past the seam in either direction', () => {
    expect(normalizeAngle(190)).toBe(-170);
    expect(normalizeAngle(-190)).toBe(170);
    expect(normalizeAngle(350)).toBe(-10);
    expect(normalizeAngle(-350)).toBe(10);
  });

  it('folds whole turns to zero or the seam', () => {
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(-360)).toBe(0);
    expect(normalizeAngle(720)).toBe(0);
    expect(normalizeAngle(540)).toBe(-180);
    expect(normalizeAngle(-540)).toBe(-180);
    expect(normalizeAngle(725)).toBe(5);
  });

  it('answers zero for a non-finite angle', () => {
    expect(normalizeAngle(Number.NaN)).toBe(0);
    expect(normalizeAngle(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeAngle(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('pinchRotation', () => {
  it('is the signed difference when no seam is crossed', () => {
    expect(pinchRotation(0, 45)).toBe(45);
    expect(pinchRotation(45, 0)).toBe(-45);
    expect(pinchRotation(30, 30)).toBe(0);
  });

  it('takes the shortest way round the +-180 seam', () => {
    expect(pinchRotation(170, -170)).toBe(20);
    expect(pinchRotation(-170, 170)).toBe(-20);
  });

  it('reports the half turn as -180', () => {
    expect(pinchRotation(0, 180)).toBe(-180);
    expect(pinchRotation(0, -180)).toBe(-180);
    expect(pinchRotation(90, -90)).toBe(-180);
  });

  it('treats a non-finite angle as zero', () => {
    expect(pinchRotation(Number.NaN, 30)).toBe(30);
    expect(pinchRotation(30, Number.NaN)).toBe(-30);
    expect(pinchRotation(Number.NaN, Number.NaN)).toBe(0);
  });

  it('agrees with the angles the pointers actually make', () => {
    // tan(10 deg) = 0.17632698..., so the two pairs sit at +170 and -170 degrees: 20 clockwise across the seam.
    const start = pointerAngle(origin, { x: -10, y: 1.7632698070846498 });
    const current = pointerAngle(origin, { x: -10, y: -1.7632698070846498 });
    expect(pinchRotation(start, current)).toBeCloseTo(20, 8);
  });
});

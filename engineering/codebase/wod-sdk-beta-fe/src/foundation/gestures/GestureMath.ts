// Pure gesture arithmetic in screen axes with velocity in px/ms; a degenerate input answers the identity.

import { PressExtensions } from '../dom/PressExtensions';

import { GestureAxis } from './enums/GestureAxis';
import { SwipeDirection } from './enums/SwipeDirection';

/** A point in screen coordinates — `clientX` / `clientY` as reported by a pointer event. */
export interface GesturePoint {
  /** Horizontal position in CSS pixels, growing rightward. */
  readonly x: number;
  /** Vertical position in CSS pixels, growing DOWNWARD. */
  readonly y: number;
}

/** A point plus the moment it was observed — one entry in a gesture's trailing movement history. */
export interface GestureSample extends GesturePoint {
  /** Timestamp in milliseconds, from the source event's `timeStamp`. Only differences are ever used. */
  readonly t: number;
}

/** Radians-per-degree conversion, hoisted so the trig helpers don't recompute it per call. */
const DegreesPerRadian = 180 / Math.PI;

/** Guards a coordinate/delta against `NaN` and `Infinity`, which a synthetic event can carry in. */
function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/**
 * Returns signed speed along one axis in px/ms, or 0 for a non-positive interval.
 * @param delta - The distance on the axis, in CSS pixels.
 * @param elapsedMs - The time it took.
 * @returns The velocity.
 */
export function gestureVelocity(delta: number, elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return finiteOrZero(delta) / elapsedMs;
}

/**
 * Measures velocity over the last `windowMs` of movement, trimming stationary samples at the end.
 * @remarks Zero when the pointer rested longer than the window before release.
 * @param samples - History, oldest first; the last one is now.
 * @param windowMs - How far back to reach.
 * @returns The velocity on each axis in px/ms.
 */
export function windowedVelocity(
  samples: ReadonlyArray<GestureSample>,
  windowMs: number,
): { readonly velocityX: number; readonly velocityY: number } {
  const still = { velocityX: 0, velocityY: 0 };
  const last = samples.at(-1);
  if (last === undefined) return still;

  const limit = Number.isFinite(windowMs) ? Math.max(0, windowMs) : 0;

  // Rule 1 — walk back over samples that did not move.
  let tipIndex = samples.length - 1;
  while (tipIndex > 0) {
    const current = samples[tipIndex];
    const previous = samples[tipIndex - 1];
    if (current === undefined || previous === undefined) break;
    if (current.x !== previous.x || current.y !== previous.y) break;
    tipIndex -= 1;
  }
  const tip = samples[tipIndex];
  if (tip === undefined) return still;

  // Rule 2 — the pointer came to rest and stayed there for longer than the window.
  if (last.t - tip.t > limit) return still;

  // Chronological order means the first entry inside the window is also the oldest one inside it.
  let baseIndex = tipIndex;
  for (let index = 0; index <= tipIndex; index += 1) {
    const candidate = samples[index];
    if (candidate === undefined) continue;
    if (tip.t - candidate.t <= limit) {
      baseIndex = index;
      break;
    }
  }
  if (baseIndex === tipIndex) baseIndex -= 1; // everything earlier aged out — fall back to the previous sample

  const base = samples[baseIndex];
  if (base === undefined) return still;

  const elapsed = tip.t - base.t;
  return {
    velocityX: gestureVelocity(tip.x - base.x, elapsed),
    velocityY: gestureVelocity(tip.y - base.y, elapsed),
  };
}

/**
 * Returns the dominant direction of a displacement; an exact diagonal reads as horizontal.
 * @param dx - The horizontal displacement; negative is leftward.
 * @param dy - The vertical displacement; negative is upward.
 * @returns The direction, or `null` without movement.
 */
export function swipeDirection(dx: number, dy: number): SwipeDirection | null {
  const x = finiteOrZero(dx);
  const y = finiteOrZero(dy);
  if (x === 0 && y === 0) return null;

  // `>=` is what implements the documented horizontal tie-break.
  if (Math.abs(x) >= Math.abs(y)) return x < 0 ? SwipeDirection.Left : SwipeDirection.Right;
  return y < 0 ? SwipeDirection.Up : SwipeDirection.Down;
}

/**
 * Straight-line distance between two points, in CSS pixels.
 *
 * @param a First point.
 * @param b Second point.
 * @returns The non-negative distance; `0` if either coordinate is non-finite.
 */
export function pointerDistance(a: GesturePoint, b: GesturePoint): number {
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return 0;
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Returns the angle from `a` to `b` in degrees, clockwise from the positive x-axis.
 * @param a - The origin.
 * @param b - The target.
 * @returns Degrees within `[-180, 180]`.
 */
export function pointerAngle(a: GesturePoint, b: GesturePoint): number {
  const dx = finiteOrZero(b.x) - finiteOrZero(a.x);
  const dy = finiteOrZero(b.y) - finiteOrZero(a.y);
  return Math.atan2(dy, dx) * DegreesPerRadian;
}

/**
 * Midpoint of two points — the anchor a pinch should scale and rotate about.
 *
 * @param a First point.
 * @param b Second point.
 * @returns The midpoint in the same screen coordinates.
 */
export function pointerCenter(a: GesturePoint, b: GesturePoint): GesturePoint {
  return {
    x: (finiteOrZero(a.x) + finiteOrZero(b.x)) / 2,
    y: (finiteOrZero(a.y) + finiteOrZero(b.y)) / 2,
  };
}

/**
 * Returns a pinch's scale against its start distance, 1 when there is no baseline.
 * @param startDistance - The separation at the start.
 * @param currentDistance - The separation now.
 * @returns The scale factor.
 */
export function pinchScale(startDistance: number, currentDistance: number): number {
  if (!Number.isFinite(startDistance) || startDistance <= 0) return 1;
  return finiteOrZero(currentDistance) / startDistance;
}

/**
 * Returns a pinch's rotation in degrees, the shortest way round; positive is clockwise.
 * @param startAngle - The angle at the start.
 * @param currentAngle - The angle now.
 * @returns Degrees within `[-180, 180)`.
 */
export function pinchRotation(startAngle: number, currentAngle: number): number {
  return normalizeAngle(finiteOrZero(currentAngle) - finiteOrZero(startAngle));
}

/**
 * Wraps an arbitrary angle into a single turn.
 *
 * @param degrees Any angle, including multiples of a full turn.
 * @returns The equivalent angle within `[-180, 180)` — note `180` normalizes to `-180`.
 */
export function normalizeAngle(degrees: number): number {
  const value = finiteOrZero(degrees);
  // Double-modulo: the inner one can go negative in JS, the `+ 360` pass fixes that before re-centring on zero.
  return ((((value + 180) % 360) + 360) % 360) - 180;
}

/**
 * Zeroes the component off the locked axis.
 * @param dx - The horizontal displacement.
 * @param dy - The vertical displacement.
 * @param axis - The locked axis.
 * @returns The constrained displacement.
 */
export function constrainToAxis(
  dx: number,
  dy: number,
  axis: GestureAxis,
): { readonly dx: number; readonly dy: number } {
  const x = finiteOrZero(dx);
  const y = finiteOrZero(dy);
  if (axis === GestureAxis.X) return { dx: x, dy: 0 };
  if (axis === GestureAxis.Y) return { dx: 0, dy: y };
  return { dx: x, dy: y };
}

/**
 * Reports whether a displacement on the gesture's axis reached the threshold.
 * @param dx - The horizontal displacement.
 * @param dy - The vertical displacement.
 * @param threshold - The distance to reach; non-finite reads as 0.
 * @param axis - The locked axis.
 * @returns `true` once reached; a threshold of 0 always passes.
 */
export function exceedsThreshold(dx: number, dy: number, threshold: number, axis: GestureAxis): boolean {
  const limit = Number.isFinite(threshold) ? Math.max(0, threshold) : 0;
  const x = finiteOrZero(dx);
  const y = finiteOrZero(dy);
  if (axis === GestureAxis.X) return Math.abs(x) >= limit;
  if (axis === GestureAxis.Y) return Math.abs(y) >= limit;
  return Math.hypot(x, y) >= limit;
}

/**
 * Reports whether a pointer stayed within a hold's straight-line tolerance.
 * @param dx - The horizontal displacement since the press.
 * @param dy - The vertical displacement since the press.
 * @param tolerance - The slack in CSS pixels; non-finite reads as 0.
 * @returns `true` while within it.
 */
export function withinTolerance(dx: number, dy: number, tolerance: number): boolean {
  const limit = Number.isFinite(tolerance) ? Math.max(0, tolerance) : 0;
  return Math.hypot(finiteOrZero(dx), finiteOrZero(dy)) <= limit;
}

/**
 * Applies a `pointerTypes` allowlist; `undefined` accepts every device and an empty list none.
 * @param pointerType - The event's `pointerType`.
 * @param allowed - The allowlist.
 * @returns `true` when this pointer may drive the gesture.
 */
export function acceptsPointerType(pointerType: string, allowed: ReadonlyArray<string> | undefined): boolean {
  if (allowed === undefined) return true;
  return allowed.includes(pointerType);
}

/**
 * Clamps a long-press delay into the shared `PressExtensions.longPressDelayMs` bounds.
 * @param delayMs - The requested delay; the shared default when not finite.
 * @returns A delay within the bounds.
 */
export function clampLongPressDelay(delayMs: number | undefined): number {
  const bounds = PressExtensions.longPressDelayMs;
  if (delayMs === undefined || !Number.isFinite(delayMs)) return bounds.default;
  return Math.min(bounds.max, Math.max(bounds.min, delayMs));
}

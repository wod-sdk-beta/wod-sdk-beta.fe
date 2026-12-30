// Animates a layout change already committed, by transform only (First, Last, Invert, Play).

import { animate, noopAnimationHandle, type AnimateOptions, type AnimationHandle } from './Animate';

/** A geometry snapshot: the `DOMRect` fields used here, as a plain comparable object. */
export interface RectLike {
  /** Distance from the viewport's left edge, in pixels. */
  readonly x: number;
  /** Distance from the viewport's top edge, in pixels. */
  readonly y: number;
  /** Border-box width in pixels. */
  readonly width: number;
  /** Border-box height in pixels. */
  readonly height: number;
}

/** The "Invert" step's output — the transform that maps the element's new box back onto its old one. */
export interface FlipTransform {
  /** Horizontal offset in pixels (old left minus new left). */
  readonly translateX: number;
  /** Vertical offset in pixels (old top minus new top). */
  readonly translateY: number;
  /** Horizontal scale factor (old width over new width). `1` when the width did not change. */
  readonly scaleX: number;
  /** Vertical scale factor (old height over new height). `1` when the height did not change. */
  readonly scaleY: number;
}

/** Tunes a FLIP play. A subset of `AnimateOptions` — `fill`/`delayMs`/`iterations` are fixed by the technique. */
export type FlipOptions = Pick<AnimateOptions, 'durationMs' | 'easing' | 'isReducedMotion'>;

/** Below this, a translate (px) or a scale delta is invisible and not worth an animation. */
const FlipEpsilon = 0.01;

/** Returns `value` when it is a usable number, else `fallback` — the guard every rect field passes through. */
function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

/** Divides old size by new, returning 1 when the result is not finite. */
function safeScale(firstSize: number, lastSize: number): number {
  if (!Number.isFinite(firstSize) || !Number.isFinite(lastSize) || lastSize === 0) return 1;
  return finiteOr(firstSize / lastSize, 1);
}

/** Whether the options leave nothing to animate. */
function isStill(options: FlipOptions): boolean {
  return options.isReducedMotion === true || (options.durationMs !== undefined && options.durationMs <= 0);
}

/**
 * Measures an element's viewport box before or after a layout change.
 * @param element - The node to measure.
 * @returns A plain rect, or `null` when there is nothing measurable.
 */
export function measureRect(element: Element | null | undefined): RectLike | null {
  if (!element || typeof element.getBoundingClientRect !== 'function') return null;
  const rect = element.getBoundingClientRect();
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

/** @internal The element around `node`: its parent, or the host of the shadow root it is a child of. */
export function parentOf(node: Element): Element | undefined {
  return node.parentElement ?? (node.parentNode as Partial<ShadowRoot> | null)?.host;
}

/** @internal The scroll around `element`, which shifts its box on screen and leaves its place in the page. */
function scrollAround(element: Element): Pick<RectLike, 'x' | 'y'> {
  const view = element.ownerDocument.defaultView;
  let x = 0;
  let y = 0;
  for (let node: Element | undefined = element; node;) {
    // No scroll above a fixed box moves it.
    if (view?.getComputedStyle(node).position === 'fixed') break;
    // A shadow root's children scroll with what its host stands in.
    const around: Element | undefined = parentOf(node);
    x += around?.scrollLeft ?? 0;
    y += around?.scrollTop ?? 0;
    node = around;
  }
  return { x, y };
}

/** @internal Measures `element` in page coordinates, which a scroll between two reads leaves alone. */
export function measurePageRect(element: Element | null | undefined): RectLike | null {
  const rect = measureRect(element);
  if (!element || !rect) return null;
  const scroll = scrollAround(element);
  return { ...rect, x: rect.x + scroll.x, y: rect.y + scroll.y };
}

/** @internal Adds to `first` what a run under way adds to the box: `shown` with the run against `rest` without it. */
export function addRunOffset(first: RectLike, shown: RectLike, rest: RectLike): RectLike {
  return {
    x: first.x + finiteOr(shown.x - rest.x, 0),
    y: first.y + finiteOr(shown.y - rest.y, 0),
    width: first.width * safeScale(shown.width, rest.width),
    height: first.height * safeScale(shown.height, rest.height),
  };
}

/**
 * Computes the transform that returns an element from its `last` box to its `first` box.
 * @remarks Pure; a non-finite input or a zero-size `last` gives the identity component.
 * @param first - The geometry before the layout change.
 * @param last - The geometry after it.
 * @returns The inverting translate and scale.
 */
export function computeFlipTransform(first: RectLike, last: RectLike): FlipTransform {
  return {
    translateX: finiteOr(first.x - last.x, 0),
    translateY: finiteOr(first.y - last.y, 0),
    scaleX: safeScale(first.width, last.width),
    scaleY: safeScale(first.height, last.height),
  };
}

/**
 * Whether a transform is close enough to identity that playing it would be a wasted animation.
 *
 * @param transform The computed invert.
 * @param epsilon Tolerance for sub-pixel layout noise. Defaults to `0.01`.
 * @returns `true` when the element effectively did not move or resize.
 */
export function isIdentityFlip(transform: FlipTransform, epsilon: number = FlipEpsilon): boolean {
  return (
    Math.abs(transform.translateX) < epsilon &&
    Math.abs(transform.translateY) < epsilon &&
    Math.abs(transform.scaleX - 1) < epsilon &&
    Math.abs(transform.scaleY - 1) < epsilon
  );
}

/**
 * Renders a transform as a CSS `transform` value.
 * @remarks Translate comes before scale, so the translation is not scaled too.
 * @param transform - The computed invert.
 * @returns The CSS value.
 */
export function formatFlipTransform(transform: FlipTransform): string {
  const { translateX, translateY, scaleX, scaleY } = transform;
  return `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY})`;
}

/**
 * Measures `element` where it is now and animates it from `first`; call it after the DOM change, before paint.
 * @remarks Animates nothing without an element or `first`, when nothing moved, or with motion off.
 * @param element - The node whose layout changed.
 * @param first - The snapshot taken before the change.
 * @param options - Duration, easing and the reduced-motion switch.
 * @returns A handle for the play, already settled when nothing was animated.
 */
export function playFlip(
  element: Element | null | undefined,
  first: RectLike | null | undefined,
  options: FlipOptions = {},
): AnimationHandle {
  const last = isStill(options) ? null : measureRect(element);
  if (!element || !first || !last) return noopAnimationHandle();
  return playFlipBetween(element, first, last, options);
}

/** @internal Animates `element` between two boxes already measured, so a list measures every child before it plays. */
export function playFlipBetween(
  element: Element,
  first: RectLike,
  last: RectLike,
  options: FlipOptions = {},
): AnimationHandle {
  if (isStill(options)) return noopAnimationHandle();

  const transform = computeFlipTransform(first, last);
  if (isIdentityFlip(transform)) return noopAnimationHandle();

  const inverted = formatFlipTransform(transform);
  return animate(
    element,
    [
      { transform: inverted, transformOrigin: 'top left' },
      { transform: 'none', transformOrigin: 'top left' },
    ],
    { durationMs: options.durationMs, easing: options.easing, fill: 'none' },
  );
}

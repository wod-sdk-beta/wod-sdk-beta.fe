// Starts Web Animations API tweens that never reject, and jumps to the end state under reduced motion.

import { TransitionExtensions } from './TransitionExtensions';

/** A keyframe list (`[{ opacity: '0' }, { opacity: '1' }]`) or a property-indexed map (`{ opacity: ['0', '1'] }`). */
export type AnimationKeyframes = Array<Keyframe> | PropertyIndexedKeyframes;

/** Tunes a single `animate()` call. Mirrors the subset of `KeyframeAnimationOptions` this slice commits to. */
export interface AnimateOptions {
  /** Run length in milliseconds. `0` (or less) commits the final keyframe instantly. Defaults to `200`. */
  readonly durationMs?: number;

  /** CSS easing function (`'ease-out'`, a `cubic-bezier(…)`). Defaults to the house ease-out curve. */
  readonly easing?: string;

  /** Milliseconds to wait before the first frame. Defaults to `0`. */
  readonly delayMs?: number;

  /** Whether the animated values persist outside the active window. Defaults to `'none'` — no style residue. */
  readonly fill?: FillMode;

  /** How many times the keyframes run. Defaults to `1`. */
  readonly iterations?: number;

  /** When `true`, skip the tween and commit the final keyframe immediately. Defaults to `false`. */
  readonly isReducedMotion?: boolean;
}

/** The control surface returned by every entry point in this slice. Always safe to call, even on a no-op handle. */
export interface AnimationHandle {
  /** Settles when the animation finishes, is cancelled or is removed; never rejects. */
  readonly finished: Promise<void>;

  /** Stops the animation and reverts to the element's own styles. Settles `finished`. */
  cancel(): void;

  /** Jumps to the end of the animation. No-op on an infinite-iteration animation, which cannot finish. */
  finish(): void;

  /** Suspends playback at the current time. */
  pause(): void;

  /** Resumes playback (or restarts a finished animation). */
  play(): void;
}

/** The default duration and easing, shared with the CSS presence transitions. */
export const AnimationDefaults = {
  /** Default run length in milliseconds. */
  durationMs: TransitionExtensions.durationMs.default,
  /** Default easing curve — Tailwind `ease-out`. */
  easing: 'cubic-bezier(0, 0, 0.2, 1)',
} as const;

/** Keyframe keys that configure the frame rather than name a CSS property — never written to `style`. */
const NonStyleKeyframeKeys: ReadonlySet<string> = new Set(['offset', 'easing', 'composite']);

const noop = (): void => {};

/** Returns a settled handle for the paths that start no animation. */
export function noopAnimationHandle(): AnimationHandle {
  return { finished: Promise.resolve(), cancel: noop, finish: noop, pause: noop, play: noop };
}

/** Returns the element's inline style declaration, or `null` for a node with none. */
function inlineStyleOf(element: Element): CSSStyleDeclaration | null {
  const styled = element as Partial<ElementCSSInlineStyle>;
  return styled.style ?? null;
}

/** Writes one CSS property inline, routing custom (`--x`) and kebab-case names through `setProperty`. */
function setStyleProperty(style: CSSStyleDeclaration, property: string, value: string): void {
  if (property.includes('-')) {
    style.setProperty(property, value);
    return;
  }
  // camelCase names (`backgroundColor`) are accessors on the declaration, not `setProperty` keys.
  (style as unknown as Record<string, string>)[property] = value;
}

/** Reads the last defined value of a property-indexed keyframe entry (`['0', '1']` → `'1'`; `'1'` → `'1'`). */
function lastValueOf(value: string | Array<string> | number | null | Array<number | null> | undefined) {
  return Array.isArray(value) ? value.at(-1) : value;
}

/** Commits the last keyframe as inline styles, skipping frame-config keys and `null` values. */
export function applyFinalKeyframe(element: Element, keyframes: AnimationKeyframes): void {
  const style = inlineStyleOf(element);
  if (!style) return;

  if (Array.isArray(keyframes)) {
    const last = keyframes.at(-1);
    if (!last) return;
    for (const [property, value] of Object.entries(last)) {
      if (NonStyleKeyframeKeys.has(property) || value === null || value === undefined) continue;
      setStyleProperty(style, property, String(value));
    }
    return;
  }

  for (const [property, value] of Object.entries(keyframes)) {
    if (NonStyleKeyframeKeys.has(property)) continue;
    const resolved = lastValueOf(value);
    if (resolved === null || resolved === undefined) continue;
    setStyleProperty(style, property, String(resolved));
  }
}

/**
 * Animates `element` through `keyframes` and returns a handle to control it.
 * @remarks Commits the last frame at once when there is no element or WAAPI, under reduced motion, or at duration 0.
 * @param element - The target node; `null` or `undefined` yields a no-op handle.
 * @param keyframes - The frames to run, in either WAAPI shape.
 * @param options - Timing and the reduced-motion switch.
 * @returns A handle whose `finished` settles when the animation stops.
 */
export function animate(
  element: Element | null | undefined,
  keyframes: AnimationKeyframes,
  options: AnimateOptions = {},
): AnimationHandle {
  if (!element) return noopAnimationHandle();

  const {
    durationMs = AnimationDefaults.durationMs,
    easing = AnimationDefaults.easing,
    delayMs = 0,
    fill = 'none',
    iterations = 1,
    isReducedMotion = false,
  } = options;

  if (isReducedMotion || durationMs <= 0 || typeof element.animate !== 'function') {
    applyFinalKeyframe(element, keyframes);
    return noopAnimationHandle();
  }

  const animation = element.animate(keyframes, { duration: durationMs, easing, delay: delayMs, fill, iterations });

  // Listens for events, since `animation.finished` rejects on cancel; a new animation cannot have finished yet.
  const finished = new Promise<void>((resolve) => {
    const settle = (): void => resolve();
    animation.addEventListener('finish', settle, { once: true });
    animation.addEventListener('cancel', settle, { once: true });
    animation.addEventListener('remove', settle, { once: true });
  });

  return {
    finished,
    cancel: () => animation.cancel(),
    finish: () => {
      try {
        animation.finish();
      } catch {
        // `finish()` throws InvalidStateError on an infinite-iteration animation, which has no end to jump to.
      }
    },
    pause: () => animation.pause(),
    play: () => animation.play(),
  };
}

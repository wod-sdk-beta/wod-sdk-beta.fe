import { Breakpoint } from './enums/Breakpoint';

/** Defines a breakpoint scale: each key mapped to its minimum viewport width (px). */
export type BreakpointScale = Readonly<Record<string, number>>;

/**
 * Tailwind v4's default scale (px).
 *
 * @remarks Opt-in: an app that changed its `@theme` breakpoints passes its own map, or JS and CSS disagree.
 */
export const TailwindBreakpoints = {
  [Breakpoint.Sm]: 640,
  [Breakpoint.Md]: 768,
  [Breakpoint.Lg]: 1024,
  [Breakpoint.Xl]: 1280,
  [Breakpoint.Xxl]: 1536,
} as const satisfies Record<Breakpoint, number>;

/** Defines one breakpoint compiled to the media query that detects it. */
export interface BreakpointQuery<TKey extends string = string> {
  /** The scale key. */
  readonly key: TKey;
  /** The minimum viewport width (px). */
  readonly minWidth: number;
  /** The `(min-width: …px)` string for `matchMedia`. */
  readonly query: string;
}

/**
 * Compiles a scale into `(min-width: …)` queries, widest first.
 *
 * @param scale The breakpoint map; a width that is not a finite number of 0 or more is dropped.
 */
export function toBreakpointQueries<TScale extends BreakpointScale>(
  scale: TScale,
): ReadonlyArray<BreakpointQuery<Extract<keyof TScale, string>>> {
  return Object.entries(scale)
    .filter(([, minWidth]) => Number.isFinite(minWidth) && minWidth >= 0)
    .sort(([, left], [, right]) => right - left)
    .map(([key, minWidth]) => ({
      // `Object.entries` widens the key to `string`; it is a key of `scale`.
      key: key as Extract<keyof TScale, string>,
      minWidth,
      query: `(min-width: ${minWidth}px)`,
    }));
}

/**
 * Picks the widest matching breakpoint, or `null` below the narrowest one.
 *
 * @param queries The compiled queries, widest first.
 * @param matches The match results in the same order.
 */
export function resolveBreakpoint<TKey extends string>(
  queries: ReadonlyArray<BreakpointQuery<TKey>>,
  matches: ReadonlyArray<boolean>,
): TKey | null {
  for (const [index, entry] of queries.entries()) {
    if (matches[index] === true) return entry.key;
  }
  return null;
}

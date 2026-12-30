/* Transition / animation utility extensions — duration normalization, defaults. */

/** Input prop — symmetric number OR asymmetric `{ enter, exit }`. */
export type PresenceAnimationDurationProp = number | { readonly enter?: number; readonly exit?: number };

/** Resolved (canonical) — both sides always present. */
export interface PresenceAnimationDuration {
  readonly enter: number;
  readonly exit: number;
}

const DefaultDurationMs = 200;

function resolveDuration(d: PresenceAnimationDurationProp | undefined): PresenceAnimationDuration {
  if (typeof d === 'number') return { enter: d, exit: d };
  if (d && typeof d === 'object') {
    return {
      enter: d.enter ?? DefaultDurationMs,
      exit: d.exit ?? DefaultDurationMs,
    };
  }
  return { enter: DefaultDurationMs, exit: DefaultDurationMs };
}

/** Groups the presence durations and their resolver. */
export const TransitionExtensions = {
  resolveDuration,
  durationMs: { default: DefaultDurationMs },
} as const;

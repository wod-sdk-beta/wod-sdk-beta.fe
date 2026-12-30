/* Provides the coarse-pointer hit area — how a finger's reach grows without moving what a target shows. */

/** A coarse pointer's invisible hit area, at least 44px; position the target and do not clip it. */
export const CoarseHitArea = {
  /** Draws the hit area with `::after`. */
  After:
    'pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 ' +
    'pointer-coarse:after:size-full ' +
    'pointer-coarse:after:min-h-[min(44px,calc(100%_+_var(--coarse-hit-gap-y,var(--coarse-hit-gap,44px))))] ' +
    'pointer-coarse:after:min-w-[min(44px,calc(100%_+_var(--coarse-hit-gap-x,var(--coarse-hit-gap,44px))))] ' +
    'pointer-coarse:after:-translate-1/2',
  /** Draws the hit area with `::before`, for a target whose `::after` already draws something. */
  Before:
    'pointer-coarse:before:absolute pointer-coarse:before:top-1/2 pointer-coarse:before:left-1/2 ' +
    'pointer-coarse:before:size-full ' +
    'pointer-coarse:before:min-h-[min(44px,calc(100%_+_var(--coarse-hit-gap-y,var(--coarse-hit-gap,44px))))] ' +
    'pointer-coarse:before:min-w-[min(44px,calc(100%_+_var(--coarse-hit-gap-x,var(--coarse-hit-gap,44px))))] ' +
    'pointer-coarse:before:-translate-1/2',
  /** A horizontal-only hit area for gapless rows, such as a sidebar rail. */
  AfterX:
    'pointer-coarse:after:absolute pointer-coarse:after:inset-y-0 pointer-coarse:after:left-1/2 ' +
    'pointer-coarse:after:w-full pointer-coarse:after:min-w-11 pointer-coarse:after:-translate-x-1/2',
} as const;

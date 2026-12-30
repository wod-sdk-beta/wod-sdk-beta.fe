import { Key } from '../../foundation/dom';
import type { NumberGrid } from '../../foundation/numbers/NumberExtensions';

/** Defines the value a slider key moves, and how far. */
export interface SliderKeyOptions {
  readonly value: number;

  /** The value Home jumps to. */
  readonly min: number;

  /** The value End jumps to. */
  readonly max: number;

  /** The distance an arrow moves. */
  readonly step: number;

  /** The distance Page Up and Page Down move, and an arrow with `isShift`. */
  readonly largeStep: number;

  /** Whether Shift is held. Default `false`. */
  readonly isShift?: boolean;

  /** Whether the slider lays out right to left, which swaps the left and right arrows. Default `false`. */
  readonly isRtl?: boolean;
}

/** Extends the ARIA slider pattern's keys with the values they lead to. */
export const SliderKeyExtensions = {
  /** Resolves the value a key moves to, `null` for any other key. Unbounded: the caller clamps, snaps or wraps it. */
  next(key: string, options: SliderKeyOptions): number | null {
    const { value, min, max, largeStep, isRtl } = options;
    const step = options.isShift ? largeStep : options.step;

    switch (key) {
      case Key.ArrowUp:
        return value + step;
      case Key.ArrowDown:
        return value - step;
      case Key.ArrowRight:
        return isRtl ? value - step : value + step;
      case Key.ArrowLeft:
        return isRtl ? value + step : value - step;
      case Key.PageUp:
        return value + largeStep;
      case Key.PageDown:
        return value - largeStep;
      case Key.Home:
        return min;
      case Key.End:
        return max;
      default:
        return null;
    }
  },

  /** Whether a key moves a slider. */
  moves(key: string): boolean {
    return SliderKeyExtensions.next(key, { value: 0, min: 0, max: 0, step: 0, largeStep: 0 }) !== null;
  },

  /** Resolves the large step of a grid: the asked one, else a tenth of the span on the grid; never below `step`. */
  largeStepOf({ min, max, step }: NumberGrid, asked?: number): number {
    if (asked !== undefined && Number.isFinite(asked) && asked > 0) return Math.max(step, asked);
    return Math.max(step, Math.round((max - min) / 10 / step) * step);
  },
} as const;

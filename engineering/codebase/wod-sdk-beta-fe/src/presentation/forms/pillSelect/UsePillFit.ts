import { onMounted, shallowRef, watch, type Ref } from 'vue';
import { useResizeObserver } from '../../../foundation/observers';

/** The slack, in px, a sub-pixel layout gets before a pill counts as not fitting. */
const FitTolerancePx = 0.5;

/** Defines the widths of a line of pills, in px. */
export interface PillWidths {
  /** The width of each pill, in order. */
  readonly pills: ReadonlyArray<number>;

  /** The gap between two pills. */
  readonly gap: number;

  /** The width of the `+N` pill. */
  readonly more: number;

  /** The width of the line. */
  readonly available: number;
}

/** Contains the arithmetic behind a line of pills that ends in `+N`. */
export const PillFitExtensions = {
  /** Returns how many pills fit beside the `+N` one, or `null` when every pill fits without it. */
  countFitting({ pills, gap, more, available }: PillWidths): number | null {
    const room = available + FitTolerancePx;
    const total = pills.reduce((sum, width) => sum + width, 0) + gap * (pills.length - 1);
    if (total <= room) return null;
    let used = more;
    let count = 0;
    for (const width of pills) {
      used += gap + width;
      if (used > room) break;
      count += 1;
    }
    return count;
  },
} as const;

/** Defines what `usePillFit` measures. */
export interface PillFitSource {
  /** The line the pills share. */
  readonly strip: Readonly<Ref<HTMLElement | null>>;

  /** An off-screen row of every pill and a `+N` one at their natural widths, so hidden pills are measured too. */
  readonly probe: Readonly<Ref<HTMLElement | null>>;

  /** The pills; another set is measured again. */
  readonly items: () => ReadonlyArray<unknown>;
}

/** Counts the pills a line has room for, following its size: `null` while all fit, and before the first measure. */
export function usePillFit({ strip, probe, items }: PillFitSource): Readonly<Ref<number | null>> {
  const count = shallowRef<number | null>(null);

  function measure(): void {
    const row = probe.value;
    const line = strip.value;
    const pills = row ? [...row.children].map((pill) => pill.getBoundingClientRect().width) : [];
    const more = pills.pop();
    count.value =
      !row || !line || more === undefined || pills.length === 0
        ? null
        : PillFitExtensions.countFitting({
            pills,
            gap: Number.parseFloat(getComputedStyle(row).columnGap) || 0,
            more,
            available: line.getBoundingClientRect().width,
          });
  }

  useResizeObserver(strip, measure);
  watch(items, measure, { flush: 'post' });
  onMounted(measure);

  return count;
}

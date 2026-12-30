import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { useEventListener } from './UseEventListener';

/** The bar's height (px) assumed until it has been measured while it shows. */
const FallbackBarHeight = 56;
/** The default `threshold`, in px. */
const DefaultThreshold = 64;
/** The default `tolerance`, in px. */
const DefaultTolerance = 8;
/** The default `settleMs`. */
const DefaultSettleMs = 250;

/** An element that may not be there yet. */
type Target = HTMLElement | null | undefined;

/** Defines when {@link useHideOnScroll} hides the bar and brings it back. */
export interface HideOnScrollOptions {
  /** Lets the bar hide; on by default. */
  readonly isEnabled?: MaybeRefOrGetter<boolean>;
  /** The offset (px) within which the bar shows, and the slack a page needs to hide it; 64 by default. */
  readonly threshold?: number;
  /** The travel (px) one way that hides or reveals the bar, 8 by default. */
  readonly tolerance?: number;
  /** How long (ms) scrolling is ignored after a change, while the layout settles; 250 by default. */
  readonly settleMs?: number;
}

/** Defines what {@link useHideOnScroll} returns. */
export interface HideOnScrollHandle {
  /** Whether the bar is hidden. */
  readonly isHidden: Readonly<ShallowRef<boolean>>;
  /** Shows the bar and forgets the travel so far, as on navigation. */
  readonly reveal: () => void;
}

/**
 * Hides a top bar while a region scrolls down and shows it on the way up or on focus; see Hooks.spec.md.
 *
 * @param region The scrolling element.
 * @param bar The bar; its height is measured while it shows, 56px until then.
 */
export function useHideOnScroll(
  region: MaybeRefOrGetter<Target>,
  bar: MaybeRefOrGetter<Target>,
  options: HideOnScrollOptions = {},
): HideOnScrollHandle {
  const threshold = options.threshold ?? DefaultThreshold;
  const tolerance = options.tolerance ?? DefaultTolerance;
  const settleMs = options.settleMs ?? DefaultSettleMs;
  const isEnabled = () => toValue(options.isEnabled ?? true);
  const isHidden = shallowRef(false);
  let measuredHeight: number | undefined;
  let lastTop: number | undefined;
  /** The travel in the current direction: positive down, negative up. */
  let travel = 0;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  /** The bar's height, read only while it shows: a hidden bar's own height is not what the page gains. */
  function barHeight(): number {
    if (!isHidden.value) {
      const height = toValue(bar)?.offsetHeight;
      if (height) measuredHeight = height;
    }
    return measuredHeight ?? FallbackBarHeight;
  }

  /** Takes the region's current offset as the point travel is measured from. */
  function baseline(): void {
    lastTop = toValue(region)?.scrollTop;
    travel = 0;
  }

  /** Hides or shows the bar, then ignores scrolling while the layout settles. */
  function setHidden(next: boolean): void {
    if (isHidden.value === next) return;
    isHidden.value = next;
    travel = 0;
    if (settleTimer !== undefined) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = undefined;
      baseline();
    }, settleMs);
  }

  /** Shows the bar. */
  function reveal(): void {
    travel = 0;
    setHidden(false);
  }

  /** Sums the travel of one direction and hides or shows the bar. */
  function onScroll(): void {
    const element = toValue(region);
    if (!element || !isEnabled() || settleTimer !== undefined) return;
    const height = barHeight();
    const top = element.scrollTop;
    const delta = top - (lastTop ?? top);
    lastTop = top;
    const overflow = element.scrollHeight - element.clientHeight + (isHidden.value ? height : 0);
    if (overflow <= height + threshold || top <= threshold) {
      reveal();
      return;
    }
    if (delta === 0) return;
    travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
    if (travel >= tolerance) setHidden(true);
    else if (travel <= -tolerance) reveal();
  }

  useEventListener('scroll', onScroll, region, { passive: true });
  useEventListener('focusin', () => reveal(), bar);
  watch(() => toValue(region), baseline, { immediate: true });
  watch(isEnabled, (enabled) => {
    if (enabled) baseline();
    else reveal();
  });
  onScopeDispose(() => {
    if (settleTimer !== undefined) clearTimeout(settleTimer);
    settleTimer = undefined;
  });

  return { isHidden, reveal };
}

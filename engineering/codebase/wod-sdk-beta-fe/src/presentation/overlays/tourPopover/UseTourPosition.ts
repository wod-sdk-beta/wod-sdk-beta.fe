import { computed, shallowRef, watch, type ComputedRef, type CSSProperties, type Ref } from 'vue';
import { clamp } from '../../../foundation/numbers/NumberExtensions';
import { Side } from '../../../foundation/styles';
import type { TourRect, TourTarget } from './UseTourTarget';

/* `AnchoredPositioner` shifts along one axis only, so beside a large target its panel would leave the screen. */

/** @internal The space between the target and the panel (px). */
const TargetGap = 12;

/** @internal The space the panel keeps from the viewport's edge (px). */
const ViewportMargin = 12;

/** @internal The panel's size until it is measured (px). */
const UnmeasuredPanel = { width: 288, height: 180 };

/** @internal The measured size of the panel (px). */
type PanelSize = typeof UnmeasuredPanel;

/** Keeps one edge of the panel inside the viewport; a panel larger than it starts at the margin. */
function keepInside(start: number, size: number, viewport: number): number {
  const last = Math.max(ViewportMargin, viewport - size - ViewportMargin);
  return clamp(start, ViewportMargin, last);
}

/** Places the panel on the requested side of the target, flipping vertically where it does not fit. */
function placeBeside(rect: TourRect, panel: PanelSize, side: Side): { readonly top: number; readonly left: number } {
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const below = rect.top + rect.height + TargetGap;
  const above = rect.top - panel.height - TargetGap;
  let left = centerX - panel.width / 2;
  let top = side === Side.Top ? above : below;
  if (side === Side.Left || side === Side.Right) {
    left = side === Side.Left ? rect.left - panel.width - TargetGap : rect.left + rect.width + TargetGap;
    top = centerY - panel.height / 2;
  }
  if (top + panel.height > window.innerHeight - ViewportMargin && above >= ViewportMargin) top = above;
  if (top < ViewportMargin && below + panel.height <= window.innerHeight - ViewportMargin) top = below;
  return {
    top: keepInside(top, panel.height, window.innerHeight),
    left: keepInside(left, panel.width, window.innerWidth),
  };
}

/** Returns the panel's fixed position: beside the target, or centred once the step gave up on it. */
export function useTourPosition(
  target: TourTarget,
  panel: Readonly<Ref<HTMLElement | null>>,
  side: () => Side,
): ComputedRef<CSSProperties | undefined> {
  const size = shallowRef<PanelSize>(UnmeasuredPanel);

  // Rich content and a narrow screen change the panel's size after the target was measured.
  watch(
    panel,
    (element, _previous, onCleanup) => {
      if (!element || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (!entry) return;
        const box = entry.borderBoxSize[0];
        const width = box?.inlineSize ?? element.offsetWidth;
        const height = box?.blockSize ?? element.offsetHeight;
        if (width > 0 && height > 0) size.value = { width, height };
      });
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    },
    { flush: 'post' },
  );

  return computed(() => {
    if (typeof window === 'undefined') return undefined;
    const rect = target.rect.value;
    if (!rect && !target.isMissing.value) return undefined;
    const { width, height } = size.value;
    const { top, left } = rect
      ? placeBeside(rect, size.value, side())
      : {
          top: Math.max(ViewportMargin, (window.innerHeight - height) / 2),
          left: Math.max(ViewportMargin, (window.innerWidth - width) / 2),
        };
    return { position: 'fixed', top: `${top}px`, left: `${left}px` };
  });
}

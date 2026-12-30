import { shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { useDirectionChange } from '../../../foundation/dom/hooks/UseDirectionChange';
import { isRightToLeft } from '../../../foundation/dom/IsRightToLeft';

/** Defines which sides of a sideways scroller have more to scroll to. */
export interface ScrollEdges {
  /** Whether content is scrolled out past the left side. */
  readonly hasLeft: boolean;

  /** Whether content is still to come past the right side. */
  readonly hasRight: boolean;
}

/** Defines the live sides of a sideways scroller. */
export interface ScrollEdgesHandle {
  /** Whether content is scrolled out past the left side now. */
  readonly hasLeft: Readonly<ShallowRef<boolean>>;

  /** Whether content is still to come past the right side now. */
  readonly hasRight: Readonly<ShallowRef<boolean>>;

  /** Reads the sides again, after a change the hook cannot see. */
  readonly update: () => void;
}

/** The distance from an end that still counts as the end (px), so a fractional scroll leaves no ghost fade. */
const EdgeSlack = 1;

/** The mask stop that shows the content. */
const Shown = '#000';

/** The mask stop that hides the content. */
const Hidden = 'transparent';

/** The sides of a scroller that is not there. */
const NoEdges: ScrollEdges = { hasLeft: false, hasRight: false };

/** The width of the fade `scrollEdgeMask` draws over a side. */
export const EdgeFadeSize = '1.75rem';

/** Reads which sides of a scroller have more to scroll to, from its current measures. */
export function scrollEdgesOf(element: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>): ScrollEdges {
  const { scrollLeft, scrollWidth, clientWidth } = element;
  // A right-to-left scroller reports 0 at its right end and counts down, so its left end is the far one.
  const isMirrored = typeof Element !== 'undefined' && element instanceof Element && isRightToLeft(element);
  const fromLeft = isMirrored ? scrollWidth - clientWidth + scrollLeft : scrollLeft;
  return { hasLeft: fromLeft > EdgeSlack, hasRight: fromLeft + clientWidth < scrollWidth - EdgeSlack };
}

/** Builds the `mask-image` that fades only the sides with more to scroll to; `undefined` when neither has. */
export function scrollEdgeMask(edges: ScrollEdges, size: string = EdgeFadeSize): string | undefined {
  const stops = [
    ...(edges.hasLeft ? [Hidden, `${Shown} ${size}`] : []),
    ...(edges.hasRight ? [`${Shown} calc(100% - ${size})`, Hidden] : []),
  ];
  return stops.length ? `linear-gradient(to right, ${stops.join(', ')})` : undefined;
}

/** Tracks which sides of a sideways scroller have more to scroll to, for the cue over that side. */
export function useScrollEdges(target: MaybeRefOrGetter<HTMLElement | null | undefined>): ScrollEdgesHandle {
  const hasLeft = shallowRef(false);
  const hasRight = shallowRef(false);

  function update(): void {
    const element = toValue(target);
    const edges = element ? scrollEdgesOf(element) : NoEdges;
    hasLeft.value = edges.hasLeft;
    hasRight.value = edges.hasRight;
  }

  watch(
    () => toValue(target),
    (element, _previous, onCleanup) => {
      update();
      if (!element) return;

      const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => update());
      const watchSizes = (): void => {
        resize?.observe(element);
        for (const child of Array.from(element.children)) resize?.observe(child);
      };
      const mutations =
        typeof MutationObserver === 'undefined'
          ? undefined
          : new MutationObserver(() => {
              watchSizes();
              update();
            });

      element.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      watchSizes();
      mutations?.observe(element, { childList: true });

      onCleanup(() => {
        element.removeEventListener('scroll', update);
        window.removeEventListener('resize', update);
        resize?.disconnect();
        mutations?.disconnect();
      });
    },
    { immediate: true, flush: 'post' },
  );

  // A flip of reading direction moves the content with no scroll and no resize.
  useDirectionChange(() => toValue(target), update);

  return { hasLeft, hasRight, update };
}

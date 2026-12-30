import { computed, onMounted, shallowReactive, shallowRef, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useIntersectionObserver } from '../../../foundation/observers';

/** Defines how `useScrollSpy` observes; pass a getter so a change starts a new observer. */
export interface UseScrollSpyOptions {
  /** The margins around the observed area. Default `0px 0px -60% 0px`, the top 40% of it. */
  readonly rootMargin?: MaybeRefOrGetter<string | undefined>;

  /** The visible share of a section that counts as in view. Default `0`. */
  readonly threshold?: MaybeRefOrGetter<number | ReadonlyArray<number> | undefined>;

  /** The scrolling element observed within. Default the viewport. */
  readonly root?: MaybeRefOrGetter<Element | Document | null | undefined>;
}

/** @internal The default band: the top 40% of the root. */
const DefaultRootMargin = '0px 0px -60% 0px';

/** @internal Returns the id whose section is nearest the top, or `null` when none is in view. */
function topmostOf(ids: ReadonlyArray<string>, offsets: ReadonlyMap<string, number>): string | null {
  let topmost: string | null = null;
  let smallest = Number.POSITIVE_INFINITY;
  for (const id of ids) {
    const top = offsets.get(id);
    if (top === undefined || top >= smallest) continue;
    smallest = top;
    topmost = id;
  }
  return topmost;
}

/**
 * Tracks which section is the topmost one in view; `null` until the first intersection and when none is.
 * @param ids - The sections' element ids; an equal copy of the list changes nothing.
 */
export function useScrollSpy(
  ids: MaybeRefOrGetter<ReadonlyArray<string>>,
  options: UseScrollSpyOptions = {},
): Readonly<Ref<string | null>> {
  /* The sections may render in the calling component itself, so they are looked up only once it is mounted. */
  const isMounted = shallowRef(false);
  onMounted(() => {
    isMounted.value = true;
  });

  /* The top edge of each section in view, by id. */
  const offsets = shallowReactive(new Map<string, number>());

  useIntersectionObserver(
    () => (isMounted.value ? toValue(ids).map((id) => document.getElementById(id)) : []),
    ({ target, isIntersecting, boundingClientRect }) => {
      if (isIntersecting) offsets.set(target.id, boundingClientRect.top);
      else offsets.delete(target.id);
    },
    () => ({
      rootMargin: toValue(options.rootMargin) ?? DefaultRootMargin,
      threshold: toValue(options.threshold),
      root: toValue(options.root),
    }),
  );

  return computed(() => topmostOf(toValue(ids), offsets));
}

// Animates one element across layout changes, from the box kept at the last commit to the box it has now.

import { onScopeDispose, toValue, watch, type MaybeRefOrGetter, type WatchSource } from 'vue';

import { useReducedMotion } from '../device';
import { onClientReady } from '../dom/OnClientReady';

import type { AnimationHandle } from './Animate';
import { addRunOffset, measureRect, parentOf, playFlipBetween, type FlipOptions, type RectLike } from './Flip';

/** Tunes a `useFlip` binding. Same knobs as `playFlip`, plus an on/off switch for the whole binding. */
export interface UseFlipOptions extends FlipOptions {
  /** Whether the binding animates at all. Defaults to `true`. */
  readonly isEnabled?: boolean;
}

/** Represents an element's box, read against the element around it. */
interface KeptBox {
  readonly element: Element;
  readonly container: Element | null;
  readonly rect: RectLike;
  /** The container's own box at that reading, which tells a later change of its size. */
  readonly within: RectLike | null;
}

/** The observer of each container and the elements read against it; one observer serves them all. */
const containers = new WeakMap<Element, { readonly observer: ResizeObserver; readonly followers: Set<() => void> }>();

/** Calls `onResize` on each size change of `container` until the returned stop is called. */
function followSize(container: Element, onResize: () => void): (() => void) | null {
  if (typeof ResizeObserver === 'undefined') return null;
  let shared = containers.get(container);
  if (!shared) {
    const followers = new Set<() => void>();
    const observer = new ResizeObserver(() => {
      for (const follower of followers) follower();
    });
    observer.observe(container);
    shared = { observer, followers };
    containers.set(container, shared);
  }
  const { observer, followers } = shared;
  followers.add(onResize);
  return () => {
    followers.delete(onResize);
    if (followers.size > 0) return;
    observer.disconnect();
    containers.delete(container);
  };
}

/** The nearest element around `element` that has a box of its own, which `display: contents` does not. */
function containerOf(element: Element): Element | null {
  const view = element.ownerDocument.defaultView;
  let around = parentOf(element);
  while (around && view?.getComputedStyle(around).display === 'contents') around = parentOf(around);
  return around ?? null;
}

/** Reads `element` against its container, which what moves or scrolls around the two leaves alone. */
function readBox(element: Element | null | undefined): KeptBox | null {
  const rect = measureRect(element);
  // A box nothing renders (`display: none`, detached) is no place to move from.
  if (!element || !rect || (rect.width === 0 && rect.height === 0)) return null;
  const container = containerOf(element);
  const within = measureRect(container);
  // A fixed box is placed by the viewport, not by its container.
  const isFixed = element.ownerDocument.defaultView?.getComputedStyle(element).position === 'fixed';
  if (!container || !within || isFixed) return { element, container, rect, within };
  const x = rect.x - within.x + container.scrollLeft;
  const y = rect.y - within.y + container.scrollTop;
  return { element, container, rect: { ...rect, x, y }, within };
}

/**
 * FLIP-animates one element whenever `deps` change its layout.
 * @remarks The move is read against the element around it; nothing is measured before mount.
 * @param target - The element whose layout changes.
 * @param deps - The watch sources whose change moves the layout.
 * @param options - Duration, easing, `isReducedMotion` and `isEnabled`, read at play time.
 */
export function useFlip<T extends Element = HTMLElement>(
  target: MaybeRefOrGetter<T | null | undefined>,
  deps: WatchSource | ReadonlyArray<WatchSource>,
  options: MaybeRefOrGetter<UseFlipOptions> = {},
): void {
  const prefersReducedMotion = useReducedMotion();

  /** The box the last commit left, or `null` when there is none to move from. */
  let committed: KeptBox | null = null;
  /** The run under way. */
  let handle: AnimationHandle | null = null;
  let followed: Element | null = null;
  let stopFollowing: (() => void) | null = null;

  function cancel(): void {
    handle?.cancel();
    handle = null;
  }

  /** Re-reads the box on each size change of `container`, in place of the one followed before. */
  function follow(container: Element | null): void {
    if (container === followed) return;
    stopFollowing?.();
    followed = container;
    stopFollowing = container && followSize(container, reflow);
  }

  /** Keeps the box the element has now and returns it; call it with no run on the element. */
  function commit(element: Element | null | undefined): KeptBox | null {
    follow(element ? containerOf(element) : null);
    committed = readBox(element);
    return committed;
  }

  /** Keeps the box of an element not kept yet. */
  function seed(): void {
    const element = toValue(target) ?? null;
    if (element !== (committed?.element ?? null)) commit(element);
  }

  /** Reads the box again once the container changes size, which moves elements no dependency names. */
  function reflow(): void {
    const size = measureRect(followed);
    // The commit's own change of size arrives here too, after the box was read.
    if (committed && committed.within?.width === size?.width && committed.within?.height === size?.height) return;
    // A run shows the element off its box, so no box is kept until the run ends.
    if (handle) committed = null;
    else commit(toValue(target));
  }

  function play(): void {
    const element = toValue(target);
    // A run under way shows the element off its box, and the next move starts from what is on screen.
    const shown = handle ? readBox(element) : null;
    cancel();
    const previous = committed;
    const next = commit(element);
    const { isEnabled = true, isReducedMotion, ...flip } = toValue(options);
    // Boxes read against two containers do not compare.
    if (!isEnabled || !previous || !next || previous.container !== next.container) return;
    const first = shown ? addRunOffset(previous.rect, shown.rect, next.rect) : previous.rect;
    const run = playFlipBetween(next.element, first, next.rect, {
      ...flip,
      isReducedMotion: isReducedMotion ?? prefersReducedMotion.value,
    });
    handle = run;
    void run.finished.then(() => {
      if (handle !== run) return;
      handle = null;
      if (!committed) commit(toValue(target));
    });
  }

  // Mount keeps the first box before a change can queue a replay; the watcher keeps one that appears later.
  onClientReady(seed);
  watch(() => toValue(target), seed, { flush: 'post' });
  // `deps` alone triggers a replay; the target and options are read with `toValue` so they cannot widen it.
  watch(deps as WatchSource | Array<WatchSource>, play, { flush: 'post' });
  onScopeDispose(() => {
    cancel();
    follow(null);
  });
}

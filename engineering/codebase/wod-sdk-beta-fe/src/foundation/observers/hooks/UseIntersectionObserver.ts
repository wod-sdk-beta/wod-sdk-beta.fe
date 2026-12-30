// One `IntersectionObserver` shared by many targets, with only the added and removed ones re-observed.

import { onScopeDispose, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

import {
  intersectionSignature,
  supportsIntersectionObserver,
  toIntersectionInit,
  type IntersectionOptions,
} from '../ObserveIntersection';

/** Root/margin/threshold plus the one lifecycle knob that makes sense for a shared observer. */
export interface UseIntersectionObserverOptions extends IntersectionOptions {
  /** Whether the targets are observed. Default `true`; `false` suspends them all, `true` again re-observes. */
  readonly isEnabled?: boolean;
}

/**
 * Observes many elements with one observer, calling back per entry.
 * @param targets - The elements; nulls are skipped.
 * @param callback - Receives each entry and the observer.
 * @param options - Root, margin, threshold and `isEnabled`.
 */
export function useIntersectionObserver(
  targets: MaybeRefOrGetter<ReadonlyArray<Element | null | undefined>>,
  callback: (entry: IntersectionObserverEntry, observer: IntersectionObserver) => void,
  options?: MaybeRefOrGetter<UseIntersectionObserverOptions | undefined>,
): void {
  let observer: IntersectionObserver | null = null;
  const observed = new Set<Element>();
  let signature: string | null = null;
  let root: Element | Document | null = null;

  /** Drops the observer and forgets every target. */
  function teardown(): void {
    observer?.disconnect();
    observer = null;
    observed.clear();
  }

  watchPostEffect(() => {
    const opts = toValue(options);
    const nextSignature = intersectionSignature(opts);
    const nextRoot = opts?.root ?? null;

    // Observer init is immutable once constructed, so an options change is the one thing that forces a rebuild.
    if (nextSignature !== signature || nextRoot !== root) {
      teardown();
      signature = nextSignature;
      root = nextRoot;
    }

    const next = new Set<Element>();
    if (opts?.isEnabled !== false) {
      for (const element of toValue(targets)) {
        if (element) next.add(element);
      }
    }

    if (next.size === 0) {
      teardown();
      return;
    }
    if (!supportsIntersectionObserver()) return;

    const current =
      observer ??
      new IntersectionObserver((entries, self) => {
        for (const entry of entries) {
          if (observer === self && observed.has(entry.target)) callback(entry, self);
        }
      }, toIntersectionInit(opts));
    observer = current;

    // Snapshot before mutating — deleting from a Set mid-iteration is legal but reads as a trap.
    for (const element of [...observed]) {
      if (!next.has(element)) {
        current.unobserve(element);
        observed.delete(element);
      }
    }
    for (const element of next) {
      if (!observed.has(element)) {
        current.observe(element);
        observed.add(element);
      }
    }
  });

  onScopeDispose(teardown);
}

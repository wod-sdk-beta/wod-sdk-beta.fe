// Vue-free intersection observing that returns a disposer and does nothing without the API.

/** Root, margin, and threshold — the three knobs `IntersectionObserver` itself takes, with readonly thresholds. */
export interface IntersectionOptions {
  /** The box that defines "in view", the viewport when omitted; it must contain every target. */
  readonly root?: Element | Document | null;

  /** A CSS margin that grows or shrinks the root box, `0px` by default. */
  readonly rootMargin?: string;

  /** The visible fractions that fire the callback, 0 by default. */
  readonly threshold?: number | ReadonlyArray<number>;
}

/** A disposer that is safe to call more than once. */
export type Disposer = () => void;

/** Shared no-op for the unsupported path, so the caller's cleanup is unconditional. */
const NoopDisposer: Disposer = () => {};

/** Whether a usable `IntersectionObserver` exists — false on the server and in pre-2019 browsers. */
export function supportsIntersectionObserver(): boolean {
  return typeof IntersectionObserver !== 'undefined';
}

/**
 * Builds the DOM init, copying a threshold list into a mutable array.
 * @param options - The options, or `undefined` for the defaults.
 * @returns The init.
 */
export function toIntersectionInit(options?: IntersectionOptions): IntersectionObserverInit {
  const threshold = options?.threshold;
  const init: IntersectionObserverInit = {
    root: options?.root ?? null,
    rootMargin: options?.rootMargin ?? '0px',
    threshold: typeof threshold === 'number' ? threshold : [...(threshold ?? [0])],
  };
  return init;
}

/**
 * Keys the scalar options so a new object literal is not read as a change; `root` compares by identity.
 * @param options - The options.
 * @returns A string that changes with `rootMargin` or `threshold`.
 */
export function intersectionSignature(options?: IntersectionOptions): string {
  const threshold = options?.threshold;
  const thresholdKey = typeof threshold === 'number' ? String(threshold) : (threshold ?? [0]).join(',');
  return `${options?.rootMargin ?? '0px'}|${thresholdKey}`;
}

/**
 * Observes one element's intersection, calling back once per entry, the current state first.
 * @param element - The target.
 * @param callback - Receives each entry and the observer.
 * @param options - Root, margin and threshold.
 * @returns An idempotent disposer.
 */
export function observeIntersection(
  element: Element,
  callback: (entry: IntersectionObserverEntry, observer: IntersectionObserver) => void,
  options?: IntersectionOptions,
): Disposer {
  if (!supportsIntersectionObserver()) return NoopDisposer;

  let disposed = false;
  const observer = new IntersectionObserver((entries, self) => {
    for (const entry of entries) {
      if (!disposed) callback(entry, self);
    }
  }, toIntersectionInit(options));

  observer.observe(element);

  return () => {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
  };
}

/** Drives a stubbed `IntersectionObserver`. */
export interface IntersectionObserverStub {
  /** How many observers still watch an element. */
  watching(): number;
  /** Reports every watched element to its observer, as scrolled into view unless told otherwise. */
  fire(isIntersecting?: boolean): void;
  /** Puts the platform's observer back. */
  restore(): void;
}

/** Replaces `IntersectionObserver` with one that reports only when fired; call `restore` when the test is done. */
export function stubIntersectionObserver(): IntersectionObserverStub {
  const observers = new Set<FakeObserver>();

  class FakeObserver {
    readonly targets = new Set<Element>();
    readonly root: IntersectionObserverInit['root'];
    readonly rootMargin: string;
    readonly thresholds: ReadonlyArray<number>;
    readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback, init: IntersectionObserverInit = {}) {
      this.callback = callback;
      this.root = init.root ?? null;
      this.rootMargin = init.rootMargin ?? '0px';
      this.thresholds = [init.threshold ?? 0].flat();
      observers.add(this);
    }
    observe(target: Element) {
      this.targets.add(target);
    }
    unobserve(target: Element) {
      this.targets.delete(target);
    }
    disconnect() {
      this.targets.clear();
    }
    takeRecords(): Array<IntersectionObserverEntry> {
      return [];
    }
  }

  const original = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver');
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: FakeObserver,
  });

  return {
    watching: () => [...observers].filter((observer) => observer.targets.size > 0).length,
    fire(isIntersecting = true) {
      for (const observer of [...observers]) {
        const entries = [...observer.targets].map((target) => entryFor(target, isIntersecting));
        if (entries.length > 0) observer.callback(entries, observer as unknown as IntersectionObserver);
      }
    },
    restore() {
      if (original) Object.defineProperty(globalThis, 'IntersectionObserver', original);
      else Reflect.deleteProperty(globalThis, 'IntersectionObserver');
    },
  };
}

function entryFor(target: Element, isIntersecting: boolean): IntersectionObserverEntry {
  const box = target.getBoundingClientRect();
  return {
    target,
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
    boundingClientRect: box,
    intersectionRect: box,
    rootBounds: null,
    time: 0,
  } as IntersectionObserverEntry;
}

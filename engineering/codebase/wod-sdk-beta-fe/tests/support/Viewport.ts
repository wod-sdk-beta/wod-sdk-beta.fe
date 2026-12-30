import { computed, type Ref } from 'vue';
import { vi } from 'vitest';
import type { DeviceClass, DeviceClassState } from '@src/foundation/device';

/** Defines which layout breakpoints a stubbed viewport reaches. */
export interface ViewportSteps {
  /** Whether the viewport is at least `md` wide (768px). */
  readonly md: boolean;

  /** Whether the viewport is at least `lg` wide (1024px). */
  readonly lg: boolean;
}

/** Contains the three viewports a responsive layout is tested at. */
export const Viewports = {
  /** Refers to a viewport past both steps. */
  Desktop: { md: true, lg: true },
  /** Refers to a viewport from `md` to `lg`. */
  Tablet: { md: true, lg: false },
  /** Refers to a viewport below `md`. */
  Phone: { md: false, lg: false },
} as const satisfies Record<string, ViewportSteps>;

/** Answers every media query with `matches` until the test ends; happy-dom lays nothing out. */
export function stubMediaQueries(matches: (query: string) => boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: matches(query),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

/** Answers the `md` and `lg` min-width queries as a viewport of that width would; any other query fails. */
export function stubViewport({ md, lg }: ViewportSteps): void {
  stubMediaQueries((query) => (query.includes('768px') ? md : query.includes('1024px') ? lg : false));
}

/** Returns what an app root's `provideDeviceTargets` provides, with the effective class held in the given ref. */
export function deviceState(effective: Ref<DeviceClass>): DeviceClassState {
  return {
    detected: computed(() => effective.value),
    effective: computed(() => effective.value),
    isShortHeight: computed(() => false),
    isCoarsePointer: computed(() => false),
  };
}

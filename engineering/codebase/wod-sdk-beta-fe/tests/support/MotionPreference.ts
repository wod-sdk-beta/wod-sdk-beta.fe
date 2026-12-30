import { vi } from 'vitest';
import { nextTick } from 'vue';

/** Drives the reader's reduced-motion setting. */
export interface MotionPreferenceStub {
  /** Turns the setting on or off, as the reader would while the page is open. */
  set(isReduced: boolean): Promise<void>;
}

/** Answers `prefers-reduced-motion` for the running test, and every other media query with `false`. */
export function stubMotionPreference(isReduced = false): MotionPreferenceStub {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let current = isReduced;
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const isMotion = query.includes('prefers-reduced-motion');
    return {
      get matches() {
        return isMotion && current;
      },
      media: query,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        isMotion && listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        listeners.delete(listener),
    } as unknown as MediaQueryList;
  });
  return {
    async set(next) {
      current = next;
      for (const listener of listeners) listener({ matches: next } as MediaQueryListEvent);
      await nextTick();
    },
  };
}

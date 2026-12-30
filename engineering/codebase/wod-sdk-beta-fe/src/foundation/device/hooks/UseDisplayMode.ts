import { computed, type ComputedRef } from 'vue';

import { useMediaQuery } from './UseMediaQuery';

import { DisplayMode } from '../enums/DisplayMode';

const FullscreenQuery = '(display-mode: fullscreen)';
const StandaloneQuery = '(display-mode: standalone)';
const MinimalUiQuery = '(display-mode: minimal-ui)';

/** Tracks the display mode; `browser` when no query matches, under SSR too. */
export function useDisplayMode(): ComputedRef<DisplayMode> {
  const fullscreen = useMediaQuery(FullscreenQuery);
  const standalone = useMediaQuery(StandaloneQuery);
  const minimalUi = useMediaQuery(MinimalUiQuery);

  // A window can match two queries, so the most specific presentation is tested first.
  return computed(() => {
    if (fullscreen.value) return DisplayMode.Fullscreen;
    if (standalone.value) return DisplayMode.Standalone;
    if (minimalUi.value) return DisplayMode.MinimalUi;
    return DisplayMode.Browser;
  });
}

/**
 * Tracks whether the app runs installed, in any mode other than `browser`.
 *
 * @remarks `false` also on iOS before 16.4, so use it to add an affordance, never to withhold one.
 */
export function useIsInstalled(): ComputedRef<boolean> {
  const mode = useDisplayMode();
  return computed(() => mode.value !== DisplayMode.Browser);
}

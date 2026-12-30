import { onScopeDispose, shallowRef, toValue, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

import {
  enterFullscreen,
  exitFullscreen,
  isFullscreen,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen,
} from '../Fullscreen';
import type { ScreenRequestResult } from '../ScreenOutcome';

/** Defines what `useFullscreen` returns. */
export interface FullscreenControls {
  /** Whether anything is currently presented fullscreen — including a transition this composable did not initiate. */
  readonly isFullscreen: Readonly<ShallowRef<boolean>>;

  /** Whether the Fullscreen API is present. `false` under SSR; render the control only once this is `true`. */
  readonly isSupported: Readonly<ShallowRef<boolean>>;

  /** Presents the composable's target fullscreen. Call from a user gesture. Resolves to the result; never throws. */
  readonly enter: () => Promise<ScreenRequestResult>;

  /** Leaves fullscreen. Resolves to `ok` when nothing was presented. Never throws. */
  readonly exit: () => Promise<ScreenRequestResult>;

  /** Exits when presented, enters otherwise. Call from a user gesture. Never throws. */
  readonly toggle: () => Promise<ScreenRequestResult>;
}

/**
 * Tracks fullscreen state and exposes enter, exit and toggle against an optional target.
 *
 * @param target The element to present, read at call time; the document root when omitted.
 */
export function useFullscreen(target?: MaybeRefOrGetter<Element | null | undefined>): FullscreenControls {
  const active = shallowRef(false);
  const isSupported = shallowRef(false);

  let unsubscribe: (() => void) | undefined;

  onClientReady(() => {
    const sync = (): void => {
      active.value = isFullscreen();
      isSupported.value = isFullscreenSupported();
    };
    sync();
    unsubscribe = onFullscreenChange(sync);
  });

  onScopeDispose(() => {
    unsubscribe?.();
    unsubscribe = undefined;
  });

  const enter = (): Promise<ScreenRequestResult> => enterFullscreen(toValue(target) ?? undefined);
  const exit = (): Promise<ScreenRequestResult> => exitFullscreen();
  const toggle = (): Promise<ScreenRequestResult> => toggleFullscreen(toValue(target) ?? undefined);

  return { isFullscreen: active, isSupported, enter, exit, toggle };
}

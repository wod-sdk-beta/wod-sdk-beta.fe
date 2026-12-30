import { onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

import {
  getOrientation,
  getOrientationAngle,
  isOrientationLockSupported,
  lockOrientation,
  onOrientationChange,
  unlockOrientation,
} from '../ScreenOrientation';
import type { OrientationLockResult, ScreenOrientationLock, ScreenOrientationType } from '../ScreenOrientation';
import type { ScreenRequestResult } from '../ScreenOutcome';

/** Defines what `useOrientation` returns. */
export interface OrientationControls {
  /** The current device orientation, or `null` under SSR and where `screen.orientation` is absent. */
  readonly orientation: Readonly<ShallowRef<ScreenOrientationType | null>>;

  /** The current angle in degrees relative to the device's natural orientation, or `null` when unavailable. */
  readonly angle: Readonly<ShallowRef<number | null>>;

  /** Whether locking is present. `false` under SSR, on desktop, and on Safari — hide the control when `false`. */
  readonly isSupported: Readonly<ShallowRef<boolean>>;

  /** Asks the device to hold an orientation. Enter fullscreen first. Resolves to the result; never throws. */
  readonly lock: (orientation: ScreenOrientationLock) => Promise<OrientationLockResult>;

  /** Releases the lock. Synchronous, like the platform's own `unlock()`. Never throws. */
  readonly unlock: () => ScreenRequestResult;
}

/** Tracks the device orientation and exposes the lock actions; prefer a CSS media query for layout. */
export function useOrientation(): OrientationControls {
  const orientation = shallowRef<ScreenOrientationType | null>(null);
  const angle = shallowRef<number | null>(null);
  const isSupported = shallowRef(false);

  let unsubscribe: (() => void) | undefined;

  onClientReady(() => {
    const sync = (): void => {
      orientation.value = getOrientation();
      angle.value = getOrientationAngle();
      isSupported.value = isOrientationLockSupported();
    };
    sync();
    unsubscribe = onOrientationChange(sync);
  });

  onScopeDispose(() => {
    unsubscribe?.();
    unsubscribe = undefined;
  });

  const lock = (target: ScreenOrientationLock): Promise<OrientationLockResult> => lockOrientation(target);
  const unlock = (): ScreenRequestResult => unlockOrientation();

  return { orientation, angle, isSupported, lock, unlock };
}

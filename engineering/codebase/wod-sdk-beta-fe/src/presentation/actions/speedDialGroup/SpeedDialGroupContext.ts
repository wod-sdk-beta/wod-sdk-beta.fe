import { inject, type InjectionKey, type ShallowRef } from 'vue';
import type { FloatingCorner } from '../../../foundation/styles';

/** The viewport anchor of a SpeedDialGroup (the floating-corner vocabulary). */
export type SpeedDialGroupPosition = FloatingCorner;

/** Defines the axis a SpeedDialGroup's action items fan out along. */
export const SpeedDialGroupDirection = {
  /** Refers to items stacking upward from the trigger. */
  Up: 'up',
  /** Refers to items stacking downward from the trigger. */
  Down: 'down',
  /** Refers to items stacking toward the inline start of the trigger (the left in a left-to-right page). */
  Start: 'start',
  /** Refers to items stacking toward the inline end of the trigger (the right in a left-to-right page). */
  End: 'end',
} as const;

export type SpeedDialGroupDirection = (typeof SpeedDialGroupDirection)[keyof typeof SpeedDialGroupDirection];

export interface SpeedDialGroupContextValue {
  /** The open state. Live getter — read it, don't destructure it. */
  readonly open: boolean;

  /** Sets the open state (and fires the root's `open-change`). */
  setOpen: (open: boolean) => void;

  /**
   * The trigger's element, published by `SpeedDialGroupTrigger` on mount. Escape and
   * action-select return focus here — the React original held a `MutableRefObject`
   * threaded through `composeRefs`; a Vue child writes its own element into this ref
   * instead.
   */
  triggerEl: ShallowRef<HTMLElement | null>;

  /** The resolved fan-out axis. Live getter. */
  readonly direction: SpeedDialGroupDirection;

  /** The viewport anchor. Live getter. */
  readonly position: SpeedDialGroupPosition;
}

export const SpeedDialGroupKey: InjectionKey<SpeedDialGroupContextValue> = Symbol('wod.speedDial');

/** Reads the surrounding `SpeedDialGroup`. Throws outside one — the parts are not standalone. */
export function useSpeedDialContext(): SpeedDialGroupContextValue {
  const context = inject(SpeedDialGroupKey, null);
  if (!context) throw new Error('SpeedDialGroup.* must be used inside <SpeedDialGroup>');
  return context;
}

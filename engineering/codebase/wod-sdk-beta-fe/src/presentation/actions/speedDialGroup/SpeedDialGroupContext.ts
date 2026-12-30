import { inject, type InjectionKey, type ShallowRef } from 'vue';
import type { FloatingCorner } from '../../../foundation/styles';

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

/** @internal Matches an action that takes no press. */
export const InactiveActionSelector = ':disabled,[aria-disabled="true"],[data-disabled]';

/** Defines what a `SpeedDialGroup` shares with its parts. */
export interface SpeedDialGroupContextValue {
  /** The open state. Live getter — read it, don't destructure it. */
  readonly open: boolean;

  /** Requests the open state; the root emits `update:open`. */
  readonly setOpen: (open: boolean) => void;

  /** The trigger's element, set by `SpeedDialGroupTrigger`; a close returns focus to it. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;

  /** The resolved fan-out axis. Live getter. */
  readonly direction: SpeedDialGroupDirection;

  /** The viewport anchor. Live getter. */
  readonly position: FloatingCorner;
}

/** Identifies the context of the surrounding `SpeedDialGroup`. */
export const SpeedDialGroupKey: InjectionKey<SpeedDialGroupContextValue> = Symbol('wod.speedDial');

/** Reads the surrounding `SpeedDialGroup`. Throws outside one — the parts are not standalone. */
export function useSpeedDialContext(): SpeedDialGroupContextValue {
  const context = inject(SpeedDialGroupKey, null);
  if (!context) throw new Error('SpeedDialGroup parts must be used inside <SpeedDialGroup>');
  return context;
}

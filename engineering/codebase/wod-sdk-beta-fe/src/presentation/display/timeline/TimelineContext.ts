import { inject, type InjectionKey } from 'vue';
import type { InlineSide } from '../../../foundation/styles';

/** Defines the rail state a `Timeline` root shares with its items. */
export interface TimelineContextValue {
  /** The rail side. A live getter: read it, do not destructure it. */
  readonly side: InlineSide;

  /** Whether the rows sit closer together. A live getter. */
  readonly isCompact: boolean;
}

/** Identifies the rail state of the enclosing `Timeline`. */
export const TimelineKey: InjectionKey<TimelineContextValue> = Symbol('wod.timeline');

/** Reads the enclosing `Timeline`, or `null` for an item that renders on its own. */
export function useTimelineContext(): TimelineContextValue | null {
  return inject(TimelineKey, null);
}

import { computed, getCurrentScope, onScopeDispose, shallowRef, type ComputedRef, type ShallowRef } from 'vue';
import { Temporal } from 'temporal-polyfill';

import { DocumentVisibility } from '../../dom/enums/DocumentVisibility';
import { onDocumentVisibilityChange } from '../../dom/hooks/UseIsDocumentVisible';
import { onClientReady } from '../../dom/OnClientReady';
import { MillisecondsPerMinute } from '../TimeUnits';

/** @internal The clocks of the live readers, which one timer moves. */
const clocks = new Set<ShallowRef<number>>();

/** @internal The timer of the next minute. */
let timer: ReturnType<typeof setTimeout> | undefined;

/** @internal Ends the watch on the page's visibility. */
let unwatch: (() => void) | undefined;

/** @internal Moves every clock to now and waits for the next minute; a hidden page waits until it is shown. */
function tick(): void {
  clearTimeout(timer);
  if (document.visibilityState === DocumentVisibility.Hidden) return;
  const now = Date.now();
  for (const clock of clocks) clock.value = now;
  timer = setTimeout(tick, MillisecondsPerMinute - (now % MillisecondsPerMinute));
}

/** Returns the time in epoch ms: read at once, then on the client at each minute the page is visible. */
export function useMinuteClock(): Readonly<ShallowRef<number>> {
  const clock = shallowRef(Date.now());
  onClientReady(() => {
    if (clocks.size === 0) unwatch = onDocumentVisibilityChange(tick);
    clocks.add(clock);
    tick();
  });
  if (getCurrentScope()) {
    onScopeDispose(() => {
      if (!clocks.delete(clock) || clocks.size > 0) return;
      clearTimeout(timer);
      unwatch?.();
    });
  }
  return clock;
}

/**
 * Returns today, moved at midnight; the same object until the day changes.
 *
 * @param timeZone The zone whose date it is. Default the viewer's.
 */
export function useToday(timeZone?: () => string): ComputedRef<Temporal.PlainDate> {
  const clock = useMinuteClock();
  return computed<Temporal.PlainDate>((shown) => {
    const zone = timeZone?.() ?? Temporal.Now.timeZoneId();
    const day = Temporal.Instant.fromEpochMilliseconds(clock.value).toZonedDateTimeISO(zone).toPlainDate();
    return shown?.equals(day) ? shown : day;
  });
}

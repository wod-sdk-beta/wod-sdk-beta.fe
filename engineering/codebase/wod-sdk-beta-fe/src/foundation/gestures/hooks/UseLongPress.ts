// Fires once a pointer is held still long enough, within a move tolerance and without capture.

import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

import { acceptsPointerType, clampLongPressDelay, withinTolerance } from '../GestureMath';

/** Default slack in CSS pixels — wide enough for finger tremor, tight enough that a deliberate drag cancels. */
const DefaultMoveTolerance = 10;

/** What the long-press handler receives when the hold completes. */
export interface LongPressPayload {
  /** Where the press began — `clientX` of the pointer-down, not of the moment the timer elapsed. */
  readonly x: number;
  /** Where the press began — `clientY` of the pointer-down. */
  readonly y: number;
  /** The `pointerdown` event that opened the hold; the completion is a timer, not an event. */
  readonly event: PointerEvent;
}

/** Tunes how a hold is recognized. */
export interface LongPressOptions {
  /** The hold duration, clamped into `PressExtensions.longPressDelayMs`, whose default it takes. */
  readonly delayMs?: number;

  /** CSS pixels the pointer may drift before the hold is abandoned. Defaults to `10`. */
  readonly moveTolerance?: number;

  /** Whether the gesture responds, true by default; turning it off drops a hold in progress. */
  readonly isEnabled?: boolean;

  /** Input devices allowed to drive the hold. Omit for no filter; an empty array accepts nothing. */
  readonly pointerTypes?: ReadonlyArray<string>;
}

/** Mutable state of one in-flight hold; `null` between presses. */
interface LongPressState {
  readonly pointerId: number;
  readonly originX: number;
  readonly originY: number;
  readonly timer: ReturnType<typeof setTimeout>;
}

/**
 * Runs `handler` once the pointer is held on `target` for `delayMs` within `moveTolerance`.
 * @remarks Pointer-up, cancel, drifting past the tolerance and disposal all cancel it.
 * @param target - The element to watch.
 * @param handler - Runs once when the hold completes.
 * @param options - Delay, tolerance, enablement and pointer-type filter.
 */
export function useLongPress(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  handler: (payload: LongPressPayload) => void,
  options?: MaybeRefOrGetter<LongPressOptions | undefined>,
): void {
  // Each on its own, so another option, or a target getter with the same answer, does not drop a hold in progress.
  const isEnabled = computed(() => toValue(options)?.isEnabled !== false);
  const node = computed(() => toValue(target));

  watchPostEffect((onCleanup) => {
    if (!isEnabled.value) return;
    const current = node.value;
    if (!current) return;
    // Re-bound with its type, since narrowing does not carry into the handlers below.
    const element: HTMLElement = current;

    let state: LongPressState | null = null;
    // Held so both a cancelled hold and the watcher's cleanup detach the window listeners exactly once.
    let detachWindow: (() => void) | null = null;

    /** Clears the pending timer and window listeners. The single teardown path for every outcome. */
    function cancel(): void {
      if (state !== null) {
        clearTimeout(state.timer);
        state = null;
      }
      if (detachWindow !== null) {
        detachWindow();
        detachWindow = null;
      }
    }

    function onPointerMove(event: PointerEvent): void {
      if (state === null || event.pointerId !== state.pointerId) return;
      const tolerance = toValue(options)?.moveTolerance ?? DefaultMoveTolerance;
      if (withinTolerance(event.clientX - state.originX, event.clientY - state.originY, tolerance)) return;
      cancel(); // Drifted too far — this is a drag, not a hold.
    }

    function onPointerEnd(event: PointerEvent): void {
      if (state?.pointerId === event.pointerId) cancel();
    }

    function onPointerDown(event: PointerEvent): void {
      if (event.button !== 0 || !isEnabled.value) return;
      const opts = toValue(options);
      if (!acceptsPointerType(event.pointerType, opts?.pointerTypes)) return;
      if (state !== null) return; // A hold is already in flight; a second pointer does not restart it.

      const delay = clampLongPressDelay(opts?.delayMs);
      const timer = setTimeout(() => {
        const payload: LongPressPayload = { x: event.clientX, y: event.clientY, event };
        // Cleared before the handler runs, so a later pointer-up or an unmount finds no timer.
        cancel();
        handler(payload);
      }, delay);

      state = { pointerId: event.pointerId, originX: event.clientX, originY: event.clientY, timer };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);
      detachWindow = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerEnd);
        window.removeEventListener('pointercancel', onPointerEnd);
      };
    }

    element.addEventListener('pointerdown', onPointerDown);
    onCleanup(() => {
      element.removeEventListener('pointerdown', onPointerDown);
      cancel(); // Torn down mid-hold: timer cleared, listeners detached.
    });
  });
}

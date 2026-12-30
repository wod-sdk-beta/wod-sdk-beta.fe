// Tracks one pointer with pointer capture and window listeners; set `touch-action` on the element.

import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

import { GestureAxis } from '../enums/GestureAxis';
import {
  acceptsPointerType,
  constrainToAxis,
  exceedsThreshold,
  windowedVelocity,
  type GestureSample,
} from '../GestureMath';

/** How many trailing samples to retain for the velocity window — see `VelocityWindowMs`. */
const MaxSamples = 16;

/** Velocity reads the last 80 ms, so a release at rest or after a slow drag is judged by recent movement. */
const VelocityWindowMs = 80;

/** What a drag handler receives — the full state of the gesture at the moment of the call. */
export interface DragPayload {
  /** Horizontal distance from the press origin, in CSS pixels. Zeroed when `axis` is `'y'`. */
  readonly dx: number;
  /** Vertical distance from the press origin, in CSS pixels. Zeroed when `axis` is `'x'`. */
  readonly dy: number;
  /** Current pointer position — the event's `clientX`, viewport-relative and never axis-constrained. */
  readonly x: number;
  /** Current pointer position — the event's `clientY`, viewport-relative and never axis-constrained. */
  readonly y: number;
  /** Horizontal speed in px/ms over the recent movement window, NOT over the whole drag. Signed. */
  readonly velocityX: number;
  /** Vertical speed in px/ms over the recent movement window, NOT over the whole drag. Signed. */
  readonly velocityY: number;
  /** Milliseconds since the pointer went down — the whole gesture, unlike the velocity fields. */
  readonly elapsedMs: number;
  /** The DOM pointer event that produced this payload, for `preventDefault`, modifier keys, or `pointerType`. */
  readonly event: PointerEvent;
}

/** The callbacks a drag can fire. Every one is optional. */
export interface DragHandlers {
  /** Runs once the drag is recognized: on pointer-down with no threshold, else on the first move past it. */
  readonly onDragStart?: (payload: DragPayload) => void;
  /** Fired on each subsequent pointer move while the drag is active. */
  readonly onDragMove?: (payload: DragPayload) => void;
  /** Runs on pointer-up or cancel of a recognized drag only; `event.type` tells them apart. */
  readonly onDragEnd?: (payload: DragPayload) => void;
}

/** Tunes how a drag is recognized. */
export interface DragOptions {
  /** Pixels of travel before the drag is recognized, 0 by default; raise it when the element is also clickable. */
  readonly threshold?: number;

  /** Axis the drag is locked to — gates recognition AND zeroes the off-axis delta. Defaults to `'both'`. */
  readonly axis?: GestureAxis;

  /** Whether the drag responds, true by default; turning it off drops a running drag without `onDragEnd`. */
  readonly isEnabled?: boolean;

  /** Pointer types that may drive the drag; omit for all, and an empty list allows none. */
  readonly pointerTypes?: ReadonlyArray<string>;
}

/** Mutable state of one in-flight drag; `null` between gestures. */
interface DragState {
  readonly pointerId: number;
  readonly originX: number;
  readonly originY: number;
  readonly startTime: number;
  recognized: boolean;
  readonly samples: Array<GestureSample>;
}

/**
 * Tracks a single-pointer drag on `target`, reporting distance, position and recent velocity.
 * @param target - The element to watch; `null` binds nothing.
 * @param handlers - The drag callbacks.
 * @param options - Threshold, axis, enablement and pointer-type filter.
 */
export function useDrag(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  handlers: DragHandlers,
  options?: MaybeRefOrGetter<DragOptions | undefined>,
): void {
  // Each on its own, so another option, or a target getter with the same answer, does not drop a running drag.
  const isEnabled = computed(() => toValue(options)?.isEnabled !== false);
  const node = computed(() => toValue(target));

  watchPostEffect((onCleanup) => {
    if (!isEnabled.value) return;
    const current = node.value;
    if (!current) return;
    // Re-bound with its type, since narrowing does not carry into the handlers below.
    const element: HTMLElement = current;

    let state: DragState | null = null;
    // Held so both the gesture's own end and the watcher's cleanup can detach the window listeners exactly once.
    let detachWindow: (() => void) | null = null;

    /** Builds the payload shared by every handler call, applying the axis constraint to deltas and velocity. */
    function toPayload(active: DragState, event: PointerEvent): DragPayload {
      const axis = toValue(options)?.axis ?? GestureAxis.Both;
      const { dx, dy } = constrainToAxis(event.clientX - active.originX, event.clientY - active.originY, axis);
      const velocity = windowedVelocity(active.samples, VelocityWindowMs);
      const constrainedVelocity = constrainToAxis(velocity.velocityX, velocity.velocityY, axis);
      return {
        dx,
        dy,
        x: event.clientX,
        y: event.clientY,
        velocityX: constrainedVelocity.dx,
        velocityY: constrainedVelocity.dy,
        elapsedMs: event.timeStamp - active.startTime,
        event,
      };
    }

    /** Appends a sample, dropping the oldest once the window can no longer need it. */
    function sample(active: DragState, event: PointerEvent): void {
      active.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
      if (active.samples.length > MaxSamples) active.samples.shift();
    }

    /** Releases capture defensively — the pointer may already be gone, which is not an error worth throwing on. */
    function releaseCapture(pointerId: number): void {
      try {
        if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
      } catch {
        // Capture was never held, or the pointer id is stale. Either way there is nothing to release.
      }
    }

    /** Tears down one gesture: window listeners off, capture released, state cleared. */
    function finish(): void {
      if (detachWindow !== null) {
        detachWindow();
        detachWindow = null;
      }
      if (state !== null) releaseCapture(state.pointerId);
      state = null;
    }

    function onPointerMove(event: PointerEvent): void {
      if (state === null || event.pointerId !== state.pointerId) return;
      sample(state, event);

      if (!state.recognized) {
        const axis = toValue(options)?.axis ?? GestureAxis.Both;
        const threshold = toValue(options)?.threshold ?? 0;
        const rawDx = event.clientX - state.originX;
        const rawDy = event.clientY - state.originY;
        if (!exceedsThreshold(rawDx, rawDy, threshold, axis)) return;
        state.recognized = true;
        handlers.onDragStart?.(toPayload(state, event));
        return; // The move that starts a drag is the start, not also a move.
      }

      handlers.onDragMove?.(toPayload(state, event));
    }

    function onPointerEnd(event: PointerEvent): void {
      if (state === null || event.pointerId !== state.pointerId) return;
      sample(state, event);
      const recognized = state.recognized;
      const payload = toPayload(state, event);
      finish();
      // Fired after teardown so a handler that starts a new gesture (or unmounts) finds clean state.
      if (recognized) handlers.onDragEnd?.(payload);
    }

    function onPointerDown(event: PointerEvent): void {
      if (event.button !== 0 || !isEnabled.value) return;
      const opts = toValue(options);
      if (!acceptsPointerType(event.pointerType, opts?.pointerTypes)) return;
      if (state !== null) return; // Single-pointer gesture — a second finger is not this gesture's.

      state = {
        pointerId: event.pointerId,
        originX: event.clientX,
        originY: event.clientY,
        startTime: event.timeStamp,
        recognized: false,
        samples: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
      };

      // Captured at pointer-down, since a fast flick can leave the element before the threshold.
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Without capture the window listeners still deliver every move.
      }

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);
      detachWindow = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerEnd);
        window.removeEventListener('pointercancel', onPointerEnd);
      };

      const threshold = opts?.threshold ?? 0;
      // A zero threshold recognizes on contact, since a tap-and-hold never moves.
      if (threshold <= 0) {
        state.recognized = true;
        handlers.onDragStart?.(toPayload(state, event));
      }
    }

    element.addEventListener('pointerdown', onPointerDown);
    onCleanup(() => {
      element.removeEventListener('pointerdown', onPointerDown);
      finish(); // Torn down mid-drag: window listeners off and capture released, no dangling gesture.
    });
  });
}

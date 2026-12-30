import { computed, shallowRef, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue';

/** Defines a pointer's place on a track: 0 to 1 from its top-left corner, and past that range outside it. */
export interface TrackPoint {
  readonly x: number;
  readonly y: number;
}

/** Defines what a drag along a track measures and reports. */
export interface TrackDragOptions {
  /** The element the pointer is measured against. */
  readonly el: Readonly<Ref<HTMLElement | null>>;

  /** Whether the value is locked, which refuses a press and ignores the moves of a running drag. */
  readonly isInactive: MaybeRefOrGetter<boolean>;

  /** Runs once per accepted press, before its first `onMove`: focus the thumb, pick which one moves. */
  readonly onStart?: (point: TrackPoint, event: PointerEvent) => void;

  /** Takes each position, the press included. */
  readonly onMove: (point: TrackPoint, event: PointerEvent) => void;

  /** Runs once when the pointer lifts or the browser takes it away; `point` is where it lifted, else `null`. */
  readonly onEnd?: (event: PointerEvent, point: TrackPoint | null) => void;
}

/** The pointer events a drag follows. */
type TrackDragEvent = keyof Pick<
  GlobalEventHandlersEventMap,
  'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel' | 'lostpointercapture'
>;

/** Defines a drag along a track. */
export interface TrackDrag {
  readonly isDragging: ComputedRef<boolean>;

  /** The listeners of the element that takes the press: bind with `v-on`, after the passthrough attributes. */
  readonly listeners: Readonly<Record<TrackDragEvent, (event: PointerEvent) => void>>;
}

/** The button of a primary press: the left mouse button, a finger or a pen tip. */
const PrimaryButton = 0;

/** Follows one pointer from a primary press on a track to its release, wherever it travels. */
export function useTrackDrag(options: TrackDragOptions): TrackDrag {
  const pointerId = shallowRef<number | null>(null);

  /** The pointer's place on the track, or `null` while the track has no size. */
  function pointOf(event: PointerEvent): TrackPoint | null {
    const box = options.el.value?.getBoundingClientRect();
    if (!box?.width || !box.height) return null;
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  }

  /** Whether a drag runs with a different pointer, such as a second finger. */
  function isAnotherPointer(event: PointerEvent): boolean {
    return pointerId.value !== null && pointerId.value !== event.pointerId;
  }

  /** Keeps the pointer reporting to the pressed element outside its box; the browser releases it on lift. */
  function capture(event: PointerEvent): void {
    try {
      (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    } catch {
      /* A pointer the browser no longer tracks, already lifted or synthetic, has nothing to capture. */
    }
  }

  function onPointerdown(event: PointerEvent): void {
    if (event.defaultPrevented || event.button !== PrimaryButton) return;
    if (isAnotherPointer(event) || toValue(options.isInactive)) return;
    const point = pointOf(event);
    if (!point) return;

    event.preventDefault();
    pointerId.value = event.pointerId;
    capture(event);
    options.onStart?.(point, event);
    options.onMove(point, event);
  }

  function onPointermove(event: PointerEvent): void {
    if (event.pointerId !== pointerId.value || toValue(options.isInactive)) return;
    const point = pointOf(event);
    if (point) options.onMove(point, event);
  }

  function onPointerend(event: PointerEvent): void {
    if (event.pointerId !== pointerId.value) return;
    pointerId.value = null;
    /* A cancelled or lost pointer reports a place the reader did not choose. */
    options.onEnd?.(event, event.type === 'pointerup' ? pointOf(event) : null);
  }

  return {
    isDragging: computed(() => pointerId.value !== null),
    listeners: {
      pointerdown: onPointerdown,
      pointermove: onPointermove,
      pointerup: onPointerend,
      pointercancel: onPointerend,
      /* Ends a drag whose lift never arrived, such as one released over a system dialog. */
      lostpointercapture: onPointerend,
    },
  };
}

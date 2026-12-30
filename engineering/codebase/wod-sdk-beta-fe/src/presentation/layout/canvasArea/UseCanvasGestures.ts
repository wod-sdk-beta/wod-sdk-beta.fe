import { onBeforeUnmount, onMounted, shallowRef, type Ref, type ShallowRef } from 'vue';
import { Key, PointerKind } from '../../../foundation/dom';
import { wheelPixels, wheelZoomFactor, zoomAt, type CanvasPoint } from './CanvasMath';
import type { CanvasViewport } from './CanvasModels';
import { CanvasWheel } from './CanvasWheel';
import type { CanvasViewportModel } from './UseCanvasViewport';

/** @internal Pixels a pointer travels before a press becomes a drag: a mouse is precise, a finger is not. */
const DragThreshold = { Mouse: 3, Other: 8 } as const;

/** @internal Pixels one arrow key moves the plane. */
const PanStep = 40;

/** @internal What Shift multiplies an arrow key step by. */
const ShiftPanFactor = 4;

/** @internal The direction each arrow key moves the plane, against the way the reader looks. */
const PanDirections: Partial<Record<string, CanvasPoint>> = {
  [Key.ArrowLeft]: { x: 1, y: 0 },
  [Key.ArrowRight]: { x: -1, y: 0 },
  [Key.ArrowUp]: { x: 0, y: 1 },
  [Key.ArrowDown]: { x: 0, y: -1 },
};

/** @internal The keys that zoom in one step. */
const ZoomInKeys: ReadonlyArray<string> = ['+', '='];

/** @internal The keys that zoom out one step. */
const ZoomOutKeys: ReadonlyArray<string> = ['-', '_'];

/** @internal The key that returns to 100%. */
const ResetZoomKey = '0';

/** @internal The elements that own their keys and pointer. */
const FieldTags: ReadonlyArray<string> = ['INPUT', 'TEXTAREA', 'SELECT'];

/** One pointer's drag of the plane; it moves nothing until the pointer passes the drag threshold. */
interface PanGesture {
  readonly kind: 'pan';
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly origin: CanvasViewport;
  readonly isDragging: boolean;
}

/** Two pointers scaling about their midpoint, anchored where the pinch began so it stays reversible. */
interface PinchGesture {
  readonly kind: 'pinch';
  readonly ids: readonly [number, number];
  readonly startDistance: number;
  readonly startCenter: CanvasPoint;
  readonly origin: CanvasViewport;
}

/** @internal Defines what `useCanvasGestures` reads from its component. */
export interface UseCanvasGesturesOptions {
  /** The area element, which captures the pointers and hears the wheel. */
  readonly area: Readonly<Ref<HTMLElement | null>>;

  /** The viewport the gestures move. */
  readonly viewport: CanvasViewportModel;

  /** The component's props, read reactively. */
  readonly settings: { readonly wheel: CanvasWheel };
}

/** @internal Defines the handlers a `CanvasArea` binds to its root. */
export interface CanvasGestures {
  /** Whether a drag or a pinch holds the plane. */
  readonly isPanning: Readonly<ShallowRef<boolean>>;
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onPointerMove: (event: PointerEvent) => void;
  readonly onPointerEnd: (event: PointerEvent) => void;
  readonly onClickCapture: (event: MouseEvent) => void;
  readonly onKeydown: (event: KeyboardEvent) => void;
}

/** Checks whether an event started inside a field. */
function isField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || FieldTags.includes(target.tagName));
}

/** Returns the point halfway between two. */
function midpoint(a: CanvasPoint, b: CanvasPoint): CanvasPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** @internal Moves a `CanvasArea` viewport by drag, pinch, wheel and keys. */
export function useCanvasGestures(options: UseCanvasGesturesOptions): CanvasGestures {
  const { area, viewport, settings } = options;
  const isPanning = shallowRef(false);

  /* The live position of every pointer down on the area, in window coordinates, keyed by `pointerId`. */
  const pointers = new Map<number, CanvasPoint>();
  let gesture: PanGesture | PinchGesture | null = null;

  /* Set once a press becomes a drag, so the click that ends it does not activate the content under it. */
  let suppressClick = false;

  // A template `@wheel` binding is attached passively, so its `preventDefault` could not stop the page.
  function onWheel(event: WheelEvent): void {
    const root = area.value;
    if (!root) return;
    const delta = wheelPixels(event, root.clientHeight);
    if (event.ctrlKey || event.metaKey || settings.wheel === CanvasWheel.Zoom) {
      // Always claimed, or the browser zooms the whole page on a trackpad pinch.
      event.preventDefault();
      viewport.zoomBy(wheelZoomFactor(delta.y), viewport.toLocal({ x: event.clientX, y: event.clientY }));
      return;
    }
    // Claimed only when the plane moved, so the page scrolls on past the content's edge.
    if (viewport.panBy(-delta.x, -delta.y)) event.preventDefault();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || isField(event.target)) return;
    if (ZoomInKeys.includes(event.key)) viewport.zoomIn();
    else if (ZoomOutKeys.includes(event.key)) viewport.zoomOut();
    else if (event.key === ResetZoomKey) viewport.reset();
    else {
      const direction = PanDirections[event.key];
      const step = event.shiftKey ? PanStep * ShiftPanFactor : PanStep;
      if (!direction || !viewport.panBy(direction.x * step, direction.y * step)) return;
    }
    event.preventDefault();
  }

  function capture(pointerId: number): void {
    try {
      area.value?.setPointerCapture(pointerId);
    } catch {
      // The pointer already went away; the area still hears its remaining events.
    }
  }

  function release(pointerId: number): void {
    try {
      if (area.value?.hasPointerCapture(pointerId)) area.value.releasePointerCapture(pointerId);
    } catch {
      // Capture was never held, or the pointer id is stale.
    }
  }

  function beginPinch(): void {
    const [first, second] = [...pointers.entries()];
    if (!first || !second) return;
    gesture = {
      kind: 'pinch',
      ids: [first[0], second[0]],
      startDistance: Math.max(1, Math.hypot(first[1].x - second[1].x, first[1].y - second[1].y)),
      startCenter: viewport.toLocal(midpoint(first[1], second[1])),
      origin: viewport.view.value,
    };
    capture(first[0]);
    capture(second[0]);
    suppressClick = true;
    isPanning.value = true;
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || isField(event.target)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      suppressClick = false;
      gesture = {
        kind: 'pan',
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        origin: viewport.view.value,
        isDragging: false,
      };
    } else if (pointers.size === 2) beginPinch();
  }

  function onPointerMove(event: PointerEvent): void {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture;
    if (!current) return;
    if (current.kind === 'pan') {
      if (event.pointerId !== current.pointerId) return;
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (!current.isDragging) {
        const threshold = event.pointerType === PointerKind.Mouse ? DragThreshold.Mouse : DragThreshold.Other;
        if (Math.hypot(dx, dy) < threshold) return;
        gesture = { ...current, isDragging: true };
        capture(event.pointerId);
        suppressClick = true;
        isPanning.value = true;
      }
      viewport.commit({ ...current.origin, x: current.origin.x + dx, y: current.origin.y + dy });
      return;
    }
    const a = pointers.get(current.ids[0]);
    const b = pointers.get(current.ids[1]);
    if (!a || !b) return;
    // Measured from the pinch's own start, never frame to frame, so fingers returning home restore the view.
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    const zoom = viewport.limitZoom(current.origin.zoom * (distance / current.startDistance));
    const scaled = zoomAt(current.origin, zoom, current.startCenter);
    const moved = viewport.toLocal(midpoint(a, b));
    viewport.commit({
      zoom,
      x: scaled.x + moved.x - current.startCenter.x,
      y: scaled.y + moved.y - current.startCenter.y,
    });
  }

  function onPointerEnd(event: PointerEvent): void {
    if (!pointers.delete(event.pointerId)) return;
    release(event.pointerId);
    const remaining = [...pointers.entries()][0];
    if (gesture?.kind === 'pinch' && pointers.size === 1 && remaining) {
      // The finger left behind carries on as a drag from where the pinch ended.
      gesture = {
        kind: 'pan',
        pointerId: remaining[0],
        startX: remaining[1].x,
        startY: remaining[1].y,
        origin: viewport.view.value,
        isDragging: true,
      };
      return;
    }
    if (pointers.size > 0) return;
    gesture = null;
    isPanning.value = false;
    // The click a drag produces arrives in this same task; a drag with no click must not swallow a later one.
    if (suppressClick) setTimeout(() => (suppressClick = false), 0);
  }

  function onClickCapture(event: MouseEvent): void {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  onMounted(() => area.value?.addEventListener('wheel', onWheel, { passive: false }));

  onBeforeUnmount(() => {
    area.value?.removeEventListener('wheel', onWheel);
    for (const pointerId of pointers.keys()) release(pointerId);
    pointers.clear();
    gesture = null;
  });

  return { isPanning, onPointerDown, onPointerMove, onPointerEnd, onClickCapture, onKeydown };
}

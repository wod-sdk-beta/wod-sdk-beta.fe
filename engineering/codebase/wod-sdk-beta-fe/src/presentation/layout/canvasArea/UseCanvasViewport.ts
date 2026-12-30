import { computed, onBeforeUnmount, onMounted, shallowRef, type ComputedRef, type Ref } from 'vue';
import { CanvasBounds } from './CanvasBounds';
import {
  clampToContent,
  clampZoom,
  fitViewport,
  sameViewport,
  zoomAt,
  type CanvasPoint,
  type CanvasSize,
} from './CanvasMath';
import { FitZoom, type CanvasControls, type CanvasViewport } from './CanvasModels';

/** @internal Defines the props a `CanvasArea` viewport follows, read reactively. */
export interface CanvasViewportSettings {
  readonly viewport?: CanvasViewport;
  readonly initialZoom: number | typeof FitZoom;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly zoomStep: number;
  readonly bounds: CanvasBounds;
  readonly fitPadding: number;
}

/** @internal Defines what `useCanvasViewport` reads from its component. */
export interface UseCanvasViewportOptions {
  /** The component's props. */
  readonly settings: CanvasViewportSettings;

  /** The area element, whose box bounds the plane. */
  readonly area: Readonly<Ref<HTMLElement | null>>;

  /** The content plane, measured at actual size. */
  readonly plane: Readonly<Ref<HTMLElement | null>>;

  /** Reports each viewport a movement asks for. */
  readonly onChange: (viewport: CanvasViewport) => void;
}

/** @internal Defines the viewport of a `CanvasArea`: what renders, and every way to move it. */
export interface CanvasViewportModel {
  /** The viewport as rendered: zoom inside its bounds, and the content inside the area when bounded. */
  readonly view: ComputedRef<CanvasViewport>;

  /** The state and actions of the zoom controls. */
  readonly controls: ComputedRef<CanvasControls>;

  /** Keeps a zoom factor inside the bounds. */
  readonly limitZoom: (zoom: number) => number;

  /** Converts a pointer position from the window into the area's own pixels. */
  readonly toLocal: (point: CanvasPoint) => CanvasPoint;

  /** Applies a movement: stores it when uncontrolled and reports it either way. Returns whether the view moved. */
  readonly commit: (next: CanvasViewport) => boolean;

  /** Scales the zoom by `factor` about `anchor`, by default the area's center. Returns whether the view moved. */
  readonly zoomBy: (factor: number, anchor?: CanvasPoint) => boolean;

  /** Zooms in one step about the area's center. */
  readonly zoomIn: () => void;

  /** Zooms out one step about the area's center. */
  readonly zoomOut: () => void;

  /** Zooms to `zoom`, keeping `anchor`, by default the area's center, over the same content point. */
  readonly zoomTo: (zoom: number, anchor?: CanvasPoint) => void;

  /** Returns to 100%, keeping the area's center in place. */
  readonly reset: () => void;

  /** Shows all content, centered, never above 100%. */
  readonly fit: () => void;

  /** Moves the plane by a pixel offset. Returns whether it moved. */
  readonly panBy: (dx: number, dy: number) => boolean;
}

/** @internal Owns the viewport of a `CanvasArea` and measures the area and its content. */
export function useCanvasViewport(options: UseCanvasViewportOptions): CanvasViewportModel {
  const { settings, area: areaElement, plane: planeElement, onChange } = options;

  /* Fixed at setup, as `useControlled` fixes it: a controlled area never keeps a copy of the parent's viewport. */
  const isControlled = settings.viewport !== undefined;
  const internal = shallowRef<CanvasViewport>({
    x: 0,
    y: 0,
    zoom: settings.initialZoom === FitZoom ? 1 : limitZoom(settings.initialZoom),
  });
  const area = shallowRef<CanvasSize>({ width: 0, height: 0 });
  const plane = shallowRef<CanvasSize>({ width: 0, height: 0 });

  const view = computed<CanvasViewport>(() =>
    constrain(isControlled ? (settings.viewport ?? internal.value) : internal.value),
  );

  function limitZoom(zoom: number): number {
    return clampZoom(zoom, settings.minZoom, settings.maxZoom);
  }

  /** Clamps a requested viewport the same way the render does. */
  function constrain(next: CanvasViewport): CanvasViewport {
    const zoomed = { ...next, zoom: limitZoom(next.zoom) };
    return settings.bounds === CanvasBounds.Content ? clampToContent(zoomed, area.value, plane.value) : zoomed;
  }

  function commit(next: CanvasViewport): boolean {
    const constrained = constrain(next);
    if (sameViewport(constrained, view.value)) return false;
    if (!isControlled) internal.value = constrained;
    onChange(constrained);
    return true;
  }

  function center(): CanvasPoint {
    return { x: area.value.width / 2, y: area.value.height / 2 };
  }

  function toLocal(point: CanvasPoint): CanvasPoint {
    const rect = areaElement.value?.getBoundingClientRect();
    return rect ? { x: point.x - rect.left, y: point.y - rect.top } : point;
  }

  function zoomBy(factor: number, anchor: CanvasPoint = center()): boolean {
    const current = view.value;
    return commit(zoomAt(current, limitZoom(current.zoom * factor), anchor));
  }

  function zoomIn(): void {
    zoomBy(settings.zoomStep);
  }

  function zoomOut(): void {
    zoomBy(1 / settings.zoomStep);
  }

  function zoomTo(zoom: number, anchor: CanvasPoint = center()): void {
    commit(zoomAt(view.value, limitZoom(zoom), anchor));
  }

  function reset(): void {
    zoomTo(1);
  }

  /** The viewport that shows the whole plane, never above 100%. */
  function fitted(areaSize: CanvasSize, planeSize: CanvasSize): CanvasViewport {
    const { fitPadding, minZoom, maxZoom } = settings;
    return fitViewport(areaSize, planeSize, fitPadding, minZoom, Math.min(1, maxZoom));
  }

  function fit(): void {
    commit(fitted(area.value, plane.value));
  }

  function panBy(dx: number, dy: number): boolean {
    const current = view.value;
    return commit({ ...current, x: current.x + dx, y: current.y + dy });
  }

  const controls = computed<CanvasControls>(() => ({
    zoom: view.value.zoom,
    percent: Math.round(view.value.zoom * 100),
    canZoomIn: view.value.zoom < settings.maxZoom - 1e-6,
    canZoomOut: view.value.zoom > settings.minZoom + 1e-6,
    zoomIn,
    zoomOut,
    reset,
    fit,
  }));

  let observer: ResizeObserver | null = null;
  let isPlaced = false;

  /** Reads the area and the content's untransformed size; places an uncontrolled `FitZoom` area once both exist. */
  function measure(): void {
    const root = areaElement.value;
    const inner = planeElement.value;
    if (!root || !inner) return;
    const nextArea = { width: root.clientWidth, height: root.clientHeight };
    const nextPlane = { width: inner.offsetWidth, height: inner.offsetHeight };
    if (nextArea.width !== area.value.width || nextArea.height !== area.value.height) area.value = nextArea;
    if (nextPlane.width !== plane.value.width || nextPlane.height !== plane.value.height) plane.value = nextPlane;
    if (isPlaced || nextArea.width <= 0 || nextPlane.width <= 0) return;
    isPlaced = true;
    // The opening placement seeds uncontrolled state; it is not the reader's intent, so it reports nothing.
    if (!isControlled && settings.initialZoom === FitZoom) internal.value = fitted(nextArea, nextPlane);
  }

  onMounted(() => {
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(measure);
    if (areaElement.value) observer.observe(areaElement.value);
    if (planeElement.value) observer.observe(planeElement.value);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
  });

  return { view, controls, limitZoom, toLocal, commit, zoomBy, zoomIn, zoomOut, zoomTo, reset, fit, panBy };
}

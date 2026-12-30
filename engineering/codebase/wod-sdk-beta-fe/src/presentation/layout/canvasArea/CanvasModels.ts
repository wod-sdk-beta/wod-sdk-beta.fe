/** Defines the `initialZoom` of a `CanvasArea` that shows all content once it is measured. */
export const FitZoom = 'fit';

/** Where the plane sits: content point `p` renders at `p * zoom + (x, y)`, in the area's own pixels. */
export interface CanvasViewport {
  /** The offset of the content's left edge from the area's left edge. */
  readonly x: number;
  /** The offset of the content's top edge from the area's top edge. */
  readonly y: number;
  /** The scale factor; `1` is actual size. */
  readonly zoom: number;
}

/** The state and actions the `controls` slot receives. */
export interface CanvasControls {
  /** The rendered zoom factor. */
  readonly zoom: number;
  /** The rendered zoom as a whole percentage. */
  readonly percent: number;
  /** Whether a zoom-in step has room below `maxZoom`. */
  readonly canZoomIn: boolean;
  /** Whether a zoom-out step has room above `minZoom`. */
  readonly canZoomOut: boolean;
  /** Zooms in one step about the area's center. */
  readonly zoomIn: () => void;
  /** Zooms out one step about the area's center. */
  readonly zoomOut: () => void;
  /** Returns to 100%, keeping the area's center in place. */
  readonly reset: () => void;
  /** Shows all content, centered, never above 100%. */
  readonly fit: () => void;
}

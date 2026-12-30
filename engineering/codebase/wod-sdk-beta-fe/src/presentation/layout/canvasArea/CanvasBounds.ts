/** Defines how far the plane of a `CanvasArea` may move. */
export const CanvasBounds = {
  /** Refers to a scroll-like plane: content never leaves the area, and an axis shorter than the area centers. */
  Content: 'content',
  /** Refers to an open plane that pans anywhere, as a node editor does. */
  None: 'none',
} as const;

export type CanvasBounds = (typeof CanvasBounds)[keyof typeof CanvasBounds];

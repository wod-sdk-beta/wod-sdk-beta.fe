/** Defines what an unmodified wheel does on a `CanvasArea`; a pinch, or a wheel with Ctrl or ⌘ held, always zooms. */
export const CanvasWheel = {
  /** Refers to moving the plane as a scroll region would; the page scrolls on past the content's edge. */
  Pan: 'pan',
  /** Refers to zooming about the pointer, for a full-screen editor with nothing to scroll around it. */
  Zoom: 'zoom',
} as const;

export type CanvasWheel = (typeof CanvasWheel)[keyof typeof CanvasWheel];

/** Defines how a toast shows the time left before it dismisses itself. */
export const ToastTimer = {
  /** Refers to no countdown — the toast still expires on time. */
  None: 'none',
  /** Refers to a bar draining along the toast's bottom edge. */
  Bar: 'bar',
  /** Refers to a ring draining beside the close button. */
  Ring: 'ring',
  /** Refers to a ring around the close button, with a dim arc for elapsed time. */
  CloseRing: 'closeRing',
  /** Refers to the whole seconds left, counted beside the close button. */
  Seconds: 'seconds',
} as const;

export type ToastTimer = (typeof ToastTimer)[keyof typeof ToastTimer];

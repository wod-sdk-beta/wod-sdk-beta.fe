/** Defines the entry and exit motion of a toast stack. */
export const ToastMotion = {
  /** Refers to a horizontal slide in from the side of the selected corner. */
  SideSlide: 'sideSlide',
  /** Refers to a short move toward the selected top or bottom edge. */
  ShortSlide: 'shortSlide',
  /** Refers to a move by the card's height toward the selected top or bottom edge. */
  EdgeSlide: 'edgeSlide',
  /** Refers to a move toward the edge while scaling to full size. */
  SlideAndSettle: 'slideAndSettle',
} as const;

export type ToastMotion = (typeof ToastMotion)[keyof typeof ToastMotion];

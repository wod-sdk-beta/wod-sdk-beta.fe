/** Defines a height a bottom `DrawerContent` sheet rests at. */
export const DrawerSnap = {
  /** Refers to a quarter of the window, a peek that keeps the page in view. */
  Peek: 'peek',
  /** Refers to half the window. */
  Half: 'half',
  /** Refers to three quarters of the window. */
  Tall: 'tall',
  /** Refers to the window less a 3rem strip of the page. */
  Full: 'full',
  /** Refers to the content's own height, capped at `full`. */
  Content: 'content',
} as const;

export type DrawerSnap = (typeof DrawerSnap)[keyof typeof DrawerSnap];

/** Defines the ends of a menu's rows. */
export const MenuEdge = {
  /** Refers to the first enabled row. */
  First: 'first',
  /** Refers to the last enabled row. */
  Last: 'last',
} as const;

export type MenuEdge = (typeof MenuEdge)[keyof typeof MenuEdge];

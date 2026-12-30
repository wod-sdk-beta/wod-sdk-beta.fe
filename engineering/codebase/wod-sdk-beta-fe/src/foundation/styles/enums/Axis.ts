import { Orientation } from './Orientation';

/** Defines the axis something runs, scrolls or navigates along: an `Orientation`, or both at once. */
export const Axis = {
  ...Orientation,
  /** Refers to both axes, such as a two-dimensional grid. */
  Both: 'both',
} as const;

export type Axis = (typeof Axis)[keyof typeof Axis];

/** Defines the value a boolean DOM or ARIA attribute is set to. */
export const AttributeValue = {
  /** Refers to the true state, as in `aria-expanded="true"`. */
  True: 'true',

  /** Refers to the false state, where an absent attribute would mean something else. */
  False: 'false',
} as const;

export type AttributeValue = (typeof AttributeValue)[keyof typeof AttributeValue];

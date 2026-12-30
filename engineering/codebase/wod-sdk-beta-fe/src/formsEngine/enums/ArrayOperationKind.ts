/** Defines a mutation of an array field. */
export const ArrayOperationKind = {
  /** Refers to adding a row at the end. */
  Push: 'push',
  /** Refers to adding a row at an index. */
  Insert: 'insert',
  /** Refers to dropping a row. */
  Remove: 'remove',
  /** Refers to exchanging two rows. */
  Swap: 'swap',
  /** Refers to moving a row to another index. */
  Move: 'move',
} as const;

export type ArrayOperationKind = (typeof ArrayOperationKind)[keyof typeof ArrayOperationKind];

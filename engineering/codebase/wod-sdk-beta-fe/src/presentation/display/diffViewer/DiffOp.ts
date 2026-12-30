/** Defines a diff row's change operation. */
export const DiffOp = {
  /** Refers to an unchanged line. */
  Unchanged: 'unchanged',
  /** Refers to an added line. */
  Added: 'added',
  /** Refers to a removed line. */
  Removed: 'removed',
} as const;

export type DiffOp = (typeof DiffOp)[keyof typeof DiffOp];

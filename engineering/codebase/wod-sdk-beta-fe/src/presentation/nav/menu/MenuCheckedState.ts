/** Defines the `data-state` of a checkable menu row. */
export const MenuCheckedState = {
  /** Refers to a row that is on. */
  Checked: 'checked',
  /** Refers to a row that is off. */
  Unchecked: 'unchecked',
  /** Refers to a row between on and off. */
  Indeterminate: 'indeterminate',
} as const;

export type MenuCheckedState = (typeof MenuCheckedState)[keyof typeof MenuCheckedState];

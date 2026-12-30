/** Defines the ARIA role of a `Modal`. */
export const ModalRole = {
  /** Refers to a standard dialog. */
  Dialog: 'dialog',
  /** Refers to a dialog that interrupts with an urgent message. */
  AlertDialog: 'alertdialog',
} as const;

export type ModalRole = (typeof ModalRole)[keyof typeof ModalRole];

/** Defines how tall a `ModalContent` panel is; neither value outgrows the window. */
export const ModalHeight = {
  /** Refers to a panel that fits its content. */
  Auto: 'auto',
  /** Refers to a panel that holds the height of its `size` step while its content changes. */
  Fixed: 'fixed',
} as const;

export type ModalHeight = (typeof ModalHeight)[keyof typeof ModalHeight];

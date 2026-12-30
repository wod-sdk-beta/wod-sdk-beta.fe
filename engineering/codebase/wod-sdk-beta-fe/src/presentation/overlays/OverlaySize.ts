import { Size } from '../../foundation/styles';

/** Defines the size step of a `ModalContent` or `DrawerContent` panel. */
export const OverlaySize = {
  /** Refers to a narrow panel, for confirmations and short prompts. */
  Sm: Size.Sm,
  /** Refers to the default panel. */
  Md: Size.Md,
  /** Refers to a wide panel, for forms with paired fields. */
  Lg: Size.Lg,
  /** Refers to an extra-wide panel, for tables and multi-column forms. */
  Xl: Size.Xl,
  /** Refers to a panel that spans the window or its cross-axis. */
  Full: 'full',
} as const;

export type OverlaySize = (typeof OverlaySize)[keyof typeof OverlaySize];

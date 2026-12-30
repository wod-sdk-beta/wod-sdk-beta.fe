/** Defines the layout of a `ModalContent` panel below the `sm` breakpoint; from there up it is the centred card. */
export const ModalPhoneLayout = {
  /** Refers to a panel that fills the screen, its footer pinned to the bottom. */
  Fullscreen: 'fullscreen',
  /** Refers to a sheet docked to the bottom edge, rounded on top. */
  Sheet: 'sheet',
  /** Refers to the centred card, as on wider screens. */
  Card: 'card',
} as const;

export type ModalPhoneLayout = (typeof ModalPhoneLayout)[keyof typeof ModalPhoneLayout];

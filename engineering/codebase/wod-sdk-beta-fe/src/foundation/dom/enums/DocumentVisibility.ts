/** Defines the `document.visibilityState` value. */
export const DocumentVisibility = {
  /** Refers to a page at least partly on screen. */
  Visible: 'visible',
  /** Refers to a page in a background tab, a minimised window or under a locked screen. */
  Hidden: 'hidden',
} as const;

export type DocumentVisibility = (typeof DocumentVisibility)[keyof typeof DocumentVisibility];

/** Defines how a share-or-copy reached the user. */
export const ShareOutcome = {
  /** Refers to the native share sheet. */
  Shared: 'shared',
  /** Refers to the clipboard fallback. */
  Copied: 'copied',
} as const;

export type ShareOutcome = (typeof ShareOutcome)[keyof typeof ShareOutcome];

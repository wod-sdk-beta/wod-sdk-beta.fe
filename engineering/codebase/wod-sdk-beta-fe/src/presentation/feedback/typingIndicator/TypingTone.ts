/** Defines the colour of the typing dots. */
export const TypingTone = {
  /** Refers to the muted-foreground tone. */
  Muted: 'muted',
  /** Refers to the primary / brand tone. */
  Primary: 'primary',
  /** Refers to the full-emphasis foreground tone. */
  Foreground: 'foreground',
} as const;

export type TypingTone = (typeof TypingTone)[keyof typeof TypingTone];

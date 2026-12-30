/** Defines the EyebrowText color tone. */
export const EyebrowTextTone = {
  /** Refers to the muted foreground. */
  Muted: 'muted',
  /** Refers to the subtle foreground. */
  Subtle: 'subtle',
  /** Refers to the default foreground. */
  Default: 'default',
} as const;

export type EyebrowTextTone = (typeof EyebrowTextTone)[keyof typeof EyebrowTextTone];

/** Contains the classes of the eyebrow, before its tone. */
export const EyebrowTextClass = 'text-[10px] font-semibold uppercase tracking-wider';

/** Contains the text color per tone. */
export const EyebrowTextToneClass: Readonly<Record<EyebrowTextTone, string>> = {
  [EyebrowTextTone.Muted]: 'text-muted-foreground',
  [EyebrowTextTone.Subtle]: 'text-subtle-foreground',
  [EyebrowTextTone.Default]: 'text-foreground',
};

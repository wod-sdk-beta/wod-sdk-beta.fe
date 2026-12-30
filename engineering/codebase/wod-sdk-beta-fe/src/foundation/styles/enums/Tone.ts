/** Defines the semantic colour palette shared by surfaces, buttons, badges, alerts. */
export const Tone = {
  /** Refers to the neutral / default grey palette. */
  Neutral: 'neutral',
  /** Refers to the primary brand palette. */
  Primary: 'primary',
  /** Refers to the destructive / error palette. */
  Danger: 'danger',
  /** Refers to the positive / confirmation palette. */
  Success: 'success',
  /** Refers to the caution palette. */
  Warning: 'warning',
  /** Refers to the informational palette. */
  Info: 'info',
} as const;

export type Tone = (typeof Tone)[keyof typeof Tone];

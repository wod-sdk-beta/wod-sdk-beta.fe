/** Defines the tone vocabulary shared by tone-aware components (Button, Checkbox, ToggleButton, Tag, Alert, etc.). */
export const ColorTone = {
  /** Refers to the primary brand palette. */
  Primary: 'primary',
  /** Refers to the neutral / default grey palette. */
  Neutral: 'neutral',
  /** Refers to the destructive / error palette. */
  Danger: 'danger',
  /** Refers to the positive / confirmation palette. */
  Success: 'success',
  /** Refers to the caution palette. */
  Warning: 'warning',
} as const;

export type ColorTone = (typeof ColorTone)[keyof typeof ColorTone];

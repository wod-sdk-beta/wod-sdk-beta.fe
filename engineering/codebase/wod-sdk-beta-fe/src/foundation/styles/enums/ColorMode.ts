/** Defines the light/dark colour mode of the app. */
export const ColorMode = {
  /** Refers to light mode. */
  Light: 'light',
  /** Refers to dark mode. */
  Dark: 'dark',
} as const;

export type ColorMode = (typeof ColorMode)[keyof typeof ColorMode];

/** Defines what a person picks as the colour mode: a mode, or following the device. */
export const ColorModePreference = {
  ...ColorMode,
  /** Refers to following the device's setting. */
  System: 'system',
} as const;

export type ColorModePreference = (typeof ColorModePreference)[keyof typeof ColorModePreference];

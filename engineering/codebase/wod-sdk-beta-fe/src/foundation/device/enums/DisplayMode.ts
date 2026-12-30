/** Defines how the document is presented, spelled as the CSS `display-mode` values. */
export const DisplayMode = {
  /** Refers to an installed app in its own window. */
  Standalone: 'standalone',
  /** Refers to the whole screen: a kiosk, or the Fullscreen API. */
  Fullscreen: 'fullscreen',
  /** Refers to an installed window with a minimal navigation strip. */
  MinimalUi: 'minimal-ui',
  /** Refers to a browser tab, and the SSR answer. */
  Browser: 'browser',
} as const;

export type DisplayMode = (typeof DisplayMode)[keyof typeof DisplayMode];

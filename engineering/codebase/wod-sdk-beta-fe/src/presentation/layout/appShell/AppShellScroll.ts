/** Defines what scrolls inside an `AppShell`. */
export const AppShellScroll = {
  /** Refers to the main region: the header, sidebar and footer span the full window and hold still. */
  Region: 'region',
  /** Refers to the whole document, as a page scrolls; the header sticks to the top. */
  Document: 'document',
} as const;

export type AppShellScroll = (typeof AppShellScroll)[keyof typeof AppShellScroll];

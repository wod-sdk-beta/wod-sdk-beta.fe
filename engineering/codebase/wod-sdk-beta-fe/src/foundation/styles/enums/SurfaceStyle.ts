/* Provides the names of the SDK's named surface styles, so a component reads a style by member, not by class string. */

/** Defines the named surface styles of `index.css`: fill, edge and text, with blur a separate axis. */
export const SurfaceStyle = {
  /** Refers to a light pane with white text, read from `--frost-fill`, `--frost-edge` and `--frost-text`. */
  Frost: 'surface-frost',
  /** Refers to a dark tinted pane with white text, read from the `--tint-*` properties. */
  Tint: 'surface-tint',
  /** Refers to a success-tinted pane for a positive label over imagery, read from the `--success-*` properties. */
  Success: 'surface-success',
  /** Refers to the chrome pane of bars and cards, read from `--glass-fill`; add `border-glass-edge`. */
  Glass: 'surface-glass',
  /** Refers to the sidebar pane, read from `--glass-side-fill` then `--glass-fill`; add `border-glass-edge`. */
  GlassSide: 'surface-glass-side',
  /** Refers to the menu pane, read from `--glass-menu-fill` then `--glass-fill`; add `border-glass-edge`. */
  GlassMenu: 'surface-glass-menu',
} as const;

export type SurfaceStyle = (typeof SurfaceStyle)[keyof typeof SurfaceStyle];

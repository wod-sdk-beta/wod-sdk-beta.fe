/* Provides the names of the SDK's named surface styles, so a component reads a style by member, not by class string. */

/**
 * Defines the named surface styles in `src/index.css` — each a standalone `@utility` of fill, edge and text. Blur is
 * its own axis (`SurfaceBlur`); no style draws it.
 */
export const SurfaceStyle = {
  /**
   * Refers to a light pane — a light fill and edge, white text, no shade, no blur. Reads `--frost-fill` (frost-20),
   * `--frost-edge` (frost-40) and `--frost-text` (`#fff`).
   */
  Frost: 'surface-frost',
  /**
   * Refers to a dark tinted pane — a light wash and edge over a dark shade, white text, no blur. Reads `--tint-shade`
   * (shade-40), `--tint-wash` (frost-20), `--tint-edge` (frost-40) and `--tint-text` (`#fff`).
   */
  Tint: 'surface-tint',
  /**
   * Refers to a success-tinted pane — a translucent success fill and edge, light text, no blur: a positive label over
   * imagery. Reads `--success-fill` (success-900 at 60%), `--success-edge` (success at 50%) and `--success-text`
   * (success-50).
   */
  Success: 'surface-success',
  /**
   * Refers to the theme's chrome pane — a translucent fill, no blur, no border colour: the top bar, bottom bar and
   * cards. Reads `--glass-fill` (the card at 75%); reduced transparency returns the opaque card. The edge colour is
   * `border-glass-edge` (`--glass-edge`, else `--color-border`), added beside it.
   */
  Glass: 'surface-glass',
  /**
   * Refers to the theme's sidebar pane — a translucent fill, no blur, no border colour. Reads `--glass-side-fill`,
   * then `--glass-fill` (the card at 75%); reduced transparency returns the opaque card. The edge colour is
   * `border-glass-edge`, added beside it.
   */
  GlassSide: 'surface-glass-side',
  /**
   * Refers to the theme's menu pane — a translucent fill, no blur, no border colour: menus, popovers and phone
   * sheets. Reads `--glass-menu-fill`, then `--glass-fill` (the popover at 70%); reduced transparency returns the
   * opaque popover. The edge colour is `border-glass-edge`, added beside it, so a state's own border still wins.
   */
  GlassMenu: 'surface-glass-menu',
} as const;

export type SurfaceStyle = (typeof SurfaceStyle)[keyof typeof SurfaceStyle];

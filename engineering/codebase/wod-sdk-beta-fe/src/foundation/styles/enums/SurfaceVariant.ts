/** Defines the visual recipe of a surface; the glass, tint and frost ones read their theme properties. */
export const SurfaceVariant = {
  /** Refers to an opaque fill, no border, light shadow. */
  Solid: 'solid',
  /** Refers to a muted/tinted fill, no border, light shadow. */
  Soft: 'soft',
  /** Refers to an opaque fill + visible border + medium shadow. */
  Surface: 'surface',
  /** Refers to an opaque popover fill + stronger border + heavy shadow — open menus, listboxes and popovers. */
  Raised: 'raised',
  /** Refers to a transparent fill + visible border. */
  Outline: 'outline',
  /** Refers to a translucent + blur fill, no border, medium shadow — the theme's `--glass-fill` strength. */
  Glass: 'glass',
  /** Refers to a translucent + blur fill + subtle border. */
  GlassOutline: 'glassOutline',
  /** Refers to the sidebar glass: `--glass-side-fill`, no border or shadow; opaque under reduced transparency. */
  GlassSide: 'glassSide',
  /** Refers to the menu glass with its hairline and shadow, for menus, popovers and phone sheets. */
  GlassMenu: 'glassMenu',
  /** Refers to the `SurfaceStyle.Tint` style — white text over a shaded wash, for a surface laid over imagery. */
  Tint: 'tint',
  /** Refers to the `SurfaceStyle.Frost` style — white text, no shade, for an already dark or blurred panel. */
  Frost: 'frost',
  /** Refers to an opaque fill, no border, heavy shadow. */
  Elevated: 'elevated',
  /** Refers to an opaque fill, no border, no shadow. */
  Flat: 'flat',
  /** Refers to a low-alpha tinted fill + neutral border, no shadow. */
  Subtle: 'subtle',
} as const;

export type SurfaceVariant = (typeof SurfaceVariant)[keyof typeof SurfaceVariant];

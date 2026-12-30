/* A theme is a validated pair of token sets with metadata; a seed is the recipe it comes from. */

import type { Radius } from '../styles/enums/Radius';
import type { TokenSet } from './Tokens';

/** Defines the border-radius knob a theme carries, mapped onto the library's `--radius-*`. */
export type ThemeRadius = Extract<Radius, typeof Radius.Sm | typeof Radius.Md | typeof Radius.Lg>;

/** Defines a theme's lifecycle status. */
export const ThemeStatus = {
  /** Refers to hand-authored colors proven in a shipping product, never auto-nudged. */
  Validated: 'validated',
  /** Refers to an AA-proven generated or curated theme not yet seen in an app. */
  Candidate: 'candidate',
} as const;

export type ThemeStatus = (typeof ThemeStatus)[keyof typeof ThemeStatus];

/** Contrast / "is this theme proven" metadata, produced by the validator. */
export interface ThemeMeta {
  /** True iff every foreground↔surface pair clears its WCAG AA threshold in BOTH modes. */
  readonly contrastAA: boolean;

  /** The failing pairs, each as `<mode>: <fg> on <bg> = <ratio> (need <threshold>)`; empty when AA. */
  readonly failures?: ReadonlyArray<string>;
}

/** The coloured light behind a glass theme, per mode, emitted as `--theme-ambient` for `surface-ambient`. */
export interface ThemeAmbient {
  /** Light-mode backdrop layers. */
  readonly light: string;

  /** Dark-mode backdrop layers. */
  readonly dark: string;
}

/** One mode's glass values for the `--glass-*` and blur properties; an unset one keeps the SDK's glass. */
export interface ThemeGlassTokens {
  /** The chrome fill — top bar, bottom bar, cards (`--glass-fill`), e.g. `rgb(255 255 255 / 0.84)`. */
  readonly fill?: string;

  /** The sidebar fill (`--glass-side-fill`). */
  readonly sideFill?: string;

  /** The menu, popover and phone-sheet fill (`--glass-menu-fill`). */
  readonly menuFill?: string;

  /** The backdrop blur radius, a length (`--blur`). */
  readonly blur?: string;

  /** The backdrop saturation, a percentage (`--blur-saturate`). */
  readonly saturate?: string;

  /** The hairline colour between glass and content (`--glass-edge`). */
  readonly edge?: string;

  /** The inset top highlight colour (`--glass-highlight`); the emitter adds it to every shadow as a 1px line. */
  readonly highlight?: string;

  /** The chrome's outer shadow, cast down from a top bar (`--glass-shadow`). */
  readonly shadow?: string;

  /** The bottom bar's shadow, cast upward with a negative offset. */
  readonly bottomShadow?: string;

  /** The menus' outer shadow (`--glass-menu-shadow`). */
  readonly menuShadow?: string;
}

/** A theme's glass strength per mode, emitted as the `--glass-*` custom properties. */
export interface ThemeGlass {
  /** Light-mode strength. */
  readonly light: ThemeGlassTokens;

  /** Dark-mode strength. */
  readonly dark: ThemeGlassTokens;
}

/** A named, validated theme — the unit the registry stores and the emitter renders. */
export interface Theme {
  /** Stable kebab-case id; drives the `.theme-{id}` class. */
  readonly id: string;

  /** Display name. */
  readonly name: string;

  /** One-line description. */
  readonly description: string;

  /** Free-form tags for filtering/search (e.g. `["dark","cool","brand"]`). */
  readonly tags: ReadonlyArray<string>;

  /** Light-mode token values. */
  readonly light: TokenSet;

  /** Dark-mode token values. */
  readonly dark: TokenSet;

  /** Border-radius scale knob (maps to the lib's `--radius-*`). Optional. */
  readonly radius?: ThemeRadius;

  /** Page backdrop for glass themes (maps to `--theme-ambient`). Optional. */
  readonly ambient?: ThemeAmbient;

  /** Glass strength for the translucent surfaces (maps to the `--glass-*` properties). Optional. */
  readonly glass?: ThemeGlass;

  /** Lifecycle status — `validated` (real-app proven, locked) or `candidate` (engine-proven). */
  readonly status: ThemeStatus;

  /** Validation result — `meta.contrastAA === true` ⇒ the theme is "proven". */
  readonly meta: ThemeMeta;
}

/** Defines the neutral surface temperature — biases the grey ramp warm/cool/neutral. */
export const NeutralTemp = {
  /** Refers to a cool-biased grey ramp. */
  Cool: 'cool',
  /** Refers to a pure-neutral grey ramp. */
  Neutral: 'neutral',
  /** Refers to a warm-biased grey ramp. */
  Warm: 'warm',
} as const;

export type NeutralTemp = (typeof NeutralTemp)[keyof typeof NeutralTemp];

/** Defines how the accent hue is derived from the primary hue. */
export const AccentMode = {
  /** Refers to a complementary (opposite) accent hue. */
  Complementary: 'complementary',
  /** Refers to an analogous (adjacent) accent hue. */
  Analogous: 'analogous',
  /** Refers to a triadic accent hue. */
  Triadic: 'triadic',
  /** Refers to a mono (same-hue) accent. */
  Mono: 'mono',
} as const;

export type AccentMode = (typeof AccentMode)[keyof typeof AccentMode];

/** Defines a generated theme's surface finish, which is not a `SurfaceStyle`. */
export const SurfaceFinish = {
  /** Refers to gentle, low-contrast surfaces. */
  Soft: 'soft',
  /** Refers to punchier surface separation. */
  Crisp: 'crisp',
} as const;

export type SurfaceFinish = (typeof SurfaceFinish)[keyof typeof SurfaceFinish];

/** The recipe a theme is generated from; the same seed gives the same theme. */
export interface ThemeSeed {
  /** Stable kebab-case id for the produced theme. */
  readonly id: string;

  /** Display name. */
  readonly name: string;

  /** One-line description (optional — a sensible default is derived from the seed). */
  readonly description?: string;

  /** Tags to attach (generator also auto-tags temp/mode/scheme). */
  readonly tags?: ReadonlyArray<string>;

  /** Primary brand hue in degrees, 0–360. */
  readonly primaryHue: number;

  /** Neutral ramp temperature. Default `neutral`. */
  readonly neutralTemp?: NeutralTemp;

  /** Accent derivation. Default `complementary`. */
  readonly accentMode?: AccentMode;

  /** Surface finish. Default `crisp`. */
  readonly surface?: SurfaceFinish;

  /** Radius knob to carry through. Optional. */
  readonly radius?: ThemeRadius;
}

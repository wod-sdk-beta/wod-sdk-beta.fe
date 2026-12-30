/* Provides the cross-domain surface style engine — variant × tone × radius × padding × elevation. */

import { tv, type AssertExact, type VariantProps } from './Tv';
import { Tones } from './constants/Tones';
import { SurfaceBlur } from './enums/SurfaceBlur';
import { SurfaceStyle } from './enums/SurfaceStyle';
import type { SurfaceVariant } from './enums/SurfaceVariant';
import type { Tone } from './enums/Tone';

/** Provides the tailwind-variants config for every "block with a visual treatment" surface. */
export const surfaceVariants = tv({
  base: 'outline-hidden transition-colors',
  variants: {
    variant: {
      /* Opaque fill, no border, light shadow — tooltips and inline pills. */
      solid: 'shadow-sm',
      /* Muted/tinted fill, no border, light shadow — chat bubbles, inline groups. */
      soft: 'shadow-sm',
      /* Opaque fill + visible border + medium shadow — cards, panels, toasts. */
      surface: 'border shadow-md',
      /* Popover fill, stronger border and large shadow, the floating menus' default. */
      raised: 'border shadow-lg',
      /* Transparent fill + visible border — static cards, embedded info blocks. */
      outline: 'border bg-transparent',
      /* Translucent + blur, no border, medium shadow — image overlays. The blur and saturation are the theme's. */
      glass: `${SurfaceBlur.Default} shadow-md`,
      /* Translucent + blur + subtle border — premium / hero overlays. */
      glassOutline: `border ${SurfaceBlur.Default} shadow-md`,
      /* The sidebar style, the theme's blur and edge colour; no border width, no shadow. */
      glassSide: `${SurfaceStyle.GlassSide} ${SurfaceBlur.Default} border-glass-edge`,
      /* The menu style and the theme's blur, with its hairline and menu shadow. */
      glassMenu: `${SurfaceStyle.GlassMenu} ${SurfaceBlur.Default} border border-glass-edge shadow-(--glass-menu-shadow)`,
      /* Wash and edge over a shade, white text, no blur, no shadow. */
      tint: SurfaceStyle.Tint,
      /* Fill and edge, white text, no shade, no blur, no shadow. */
      frost: SurfaceStyle.Frost,
      /* Opaque fill, no border, heavy shadow — modals, drawers, command palette. */
      elevated: 'shadow-xl',
      /* Opaque fill, no border, no shadow — embedded sub-panels inside another surface. */
      flat: '',
      /* Low-alpha tinted fill + neutral border, no shadow — section bands, tinted panels. */
      subtle: 'border',
    },

    tone: { neutral: '', primary: '', danger: '', success: '', warning: '', info: '' },

    radius: {
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-2xl',
      full: 'rounded-full',
    },

    padding: {
      none: 'p-0',
      xs: 'p-1',
      sm: 'p-2',
      md: 'p-3',
      lg: 'p-4',
      xl: 'p-6',
      '2xl': 'p-8',
    },

    /* Optional shadow override — beats variant's default shadow via tailwind-merge precedence. */
    elevation: {
      0: 'shadow-none',
      1: 'shadow-sm',
      2: 'shadow-md',
      3: 'shadow-lg',
      4: 'shadow-xl',
      5: 'shadow-2xl',
    },

    /* Optional ambient treatment — layers over the variant's bg-color/shadow. */
    ambient: {
      none: '',
      sheen: 'surface-sheen',
      glow: 'surface-glow',
      bevel: 'surface-bevel',
    },
  },

  compoundVariants: [
    /* solid / elevated / flat share the same palette — opaque tone bg + tone foreground. */
    { variant: ['solid', 'elevated', 'flat'], tone: 'neutral', class: Tones.solid.neutral },
    { variant: ['solid', 'elevated', 'flat'], tone: 'primary', class: Tones.solid.primary },
    { variant: ['solid', 'elevated', 'flat'], tone: 'danger', class: Tones.solid.danger },
    { variant: ['solid', 'elevated', 'flat'], tone: 'success', class: Tones.solid.success },
    { variant: ['solid', 'elevated', 'flat'], tone: 'warning', class: Tones.solid.warning },
    { variant: ['solid', 'elevated', 'flat'], tone: 'info', class: Tones.solid.info },

    /* soft — muted/tinted bg, tone-readable text. */
    { variant: 'soft', tone: 'neutral', class: Tones.soft.neutral },
    { variant: 'soft', tone: 'primary', class: Tones.soft.primary },
    { variant: 'soft', tone: 'danger', class: Tones.soft.danger },
    { variant: 'soft', tone: 'success', class: Tones.soft.success },
    { variant: 'soft', tone: 'warning', class: Tones.soft.warning },
    { variant: 'soft', tone: 'info', class: Tones.soft.info },

    /* surface — popover bg + tone-accent border. */
    { variant: 'surface', tone: 'neutral', class: Tones.surface.neutral },
    { variant: 'surface', tone: 'primary', class: Tones.surface.primary },
    { variant: 'surface', tone: 'danger', class: Tones.surface.danger },
    { variant: 'surface', tone: 'success', class: Tones.surface.success },
    { variant: 'surface', tone: 'warning', class: Tones.surface.warning },
    { variant: 'surface', tone: 'info', class: Tones.surface.info },

    /* raised — popover bg + stronger tone border. */
    { variant: 'raised', tone: 'neutral', class: Tones.raised.neutral },
    { variant: 'raised', tone: 'primary', class: Tones.raised.primary },
    { variant: 'raised', tone: 'danger', class: Tones.raised.danger },
    { variant: 'raised', tone: 'success', class: Tones.raised.success },
    { variant: 'raised', tone: 'warning', class: Tones.raised.warning },
    { variant: 'raised', tone: 'info', class: Tones.raised.info },

    /* outline — transparent fill, tone border + tone text. */
    { variant: 'outline', tone: 'neutral', class: Tones.outline.neutral },
    { variant: 'outline', tone: 'primary', class: Tones.outline.primary },
    { variant: 'outline', tone: 'danger', class: Tones.outline.danger },
    { variant: 'outline', tone: 'success', class: Tones.outline.success },
    { variant: 'outline', tone: 'warning', class: Tones.outline.warning },
    { variant: 'outline', tone: 'info', class: Tones.outline.info },

    /* glass — translucent tinted fill + blur. */
    { variant: 'glass', tone: 'neutral', class: Tones.glass.neutral },
    { variant: 'glass', tone: 'primary', class: Tones.glass.primary },
    { variant: 'glass', tone: 'danger', class: Tones.glass.danger },
    { variant: 'glass', tone: 'success', class: Tones.glass.success },
    { variant: 'glass', tone: 'warning', class: Tones.glass.warning },
    { variant: 'glass', tone: 'info', class: Tones.glass.info },

    /* glassOutline — glass + tone border at 50% alpha. */
    { variant: 'glassOutline', tone: 'neutral', class: Tones.glassOutline.neutral },
    { variant: 'glassOutline', tone: 'primary', class: Tones.glassOutline.primary },
    { variant: 'glassOutline', tone: 'danger', class: Tones.glassOutline.danger },
    { variant: 'glassOutline', tone: 'success', class: Tones.glassOutline.success },
    { variant: 'glassOutline', tone: 'warning', class: Tones.glassOutline.warning },
    { variant: 'glassOutline', tone: 'info', class: Tones.glassOutline.info },

    /* glassSide / glassMenu — the material paints the neutral fill; a tone tints it like `glass`. */
    { variant: 'glassSide', tone: 'neutral', class: 'text-card-foreground' },
    { variant: 'glassMenu', tone: 'neutral', class: 'text-popover-foreground' },
    { variant: ['glassSide', 'glassMenu'], tone: 'primary', class: Tones.glass.primary },
    { variant: ['glassSide', 'glassMenu'], tone: 'danger', class: Tones.glass.danger },
    { variant: ['glassSide', 'glassMenu'], tone: 'success', class: Tones.glass.success },
    { variant: ['glassSide', 'glassMenu'], tone: 'warning', class: Tones.glass.warning },
    { variant: ['glassSide', 'glassMenu'], tone: 'info', class: Tones.glass.info },

    /* subtle — low-alpha tinted fill + neutral border, no shadow. */
    { variant: 'subtle', tone: 'neutral', class: Tones.subtle.neutral },
    { variant: 'subtle', tone: 'primary', class: Tones.subtle.primary },
    { variant: 'subtle', tone: 'danger', class: Tones.subtle.danger },
    { variant: 'subtle', tone: 'success', class: Tones.subtle.success },
    { variant: 'subtle', tone: 'warning', class: Tones.subtle.warning },
    { variant: 'subtle', tone: 'info', class: Tones.subtle.info },
  ],

  defaultVariants: {
    variant: 'surface',
    tone: 'neutral',
    radius: 'md',
    padding: 'none',
  },
});

/** Represents the union of every surface variant prop. */
export type SurfaceVariants = VariantProps<typeof surfaceVariants>;

/* Compile-time lock: the enums hold exactly the tv variant and tone values. */
const _assertSurfaceVariant: AssertExact<
  SurfaceVariant,
  NonNullable<VariantProps<typeof surfaceVariants>['variant']>
> = true;
const _assertTone: AssertExact<Tone, NonNullable<VariantProps<typeof surfaceVariants>['tone']>> = true;
void _assertSurfaceVariant;
void _assertTone;

/** Represents the corner-roundness axis (none · sm · md · lg · xl · 2xl · full). */
export type SurfaceRadius = NonNullable<SurfaceVariants['radius']>;

/** Represents the interior-padding axis (none · xs · sm · md · lg · xl · 2xl). */
export type SurfacePadding = NonNullable<SurfaceVariants['padding']>;

/** Represents the shadow-depth override (0–5); omitted means the variant decides. */
export type SurfaceElevation = NonNullable<SurfaceVariants['elevation']>;

/** Represents the optional ambient treatment (none · sheen · glow · bevel); omitted = none. */
export type SurfaceAmbient = NonNullable<SurfaceVariants['ambient']>;

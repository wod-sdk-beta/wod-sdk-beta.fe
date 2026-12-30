import { MarkTone } from '../enums/MarkTone';
import type { Tone } from '../enums/Tone';

/* Contains the tone-family and tone classes shared by the surface and button variants. */

/** Defines a tone-family — the variant group that picks the same bg/border/text palette. */
export const ToneFamily = {
  /** Refers to an opaque tone bg + foreground. */
  Solid: 'solid',
  /** Refers to a muted/tinted bg + tone-readable foreground. */
  Soft: 'soft',
  /** Refers to a popover bg + tone-accent border. */
  Surface: 'surface',
  /** Refers to a popover bg + a stronger tone border — open menus, listboxes and popovers. */
  Raised: 'raised',
  /** Refers to a transparent bg, tone border + tone text. */
  Outline: 'outline',
  /** Refers to a translucent tone bg + blur. */
  Glass: 'glass',
  /** Refers to a glass fill + tone-accent border at 50% alpha. */
  GlassOutline: 'glassOutline',
  /** Refers to a low-alpha tinted fill + neutral border, no shadow. */
  Subtle: 'subtle',
} as const;

export type ToneFamily = (typeof ToneFamily)[keyof typeof ToneFamily];

/** The theme's `--glass-fill`, else the popover at 70%; a literal class so Tailwind finds it. */
const GlassFill = 'bg-[color:var(--glass-fill,color-mix(in_oklab,var(--color-popover)_70%,transparent))]';

/** Contains the cross-engine palette: bg / text (+ border where applicable) per tone-family × tone. */
export const Tones: Record<ToneFamily, Record<Tone, string>> = {
  /** Opaque tone bg + foreground. Used by `solid`, `elevated`, `flat`, button defaults. */
  solid: {
    neutral: 'bg-popover text-popover-foreground',
    primary: 'bg-primary text-primary-foreground',
    danger: 'bg-destructive text-destructive-foreground',
    success: 'bg-success text-success-foreground',
    warning: 'bg-warning text-warning-foreground',
    info: 'bg-info text-info-foreground',
  },
  /** A muted tint with its `-soft-foreground`, the pair checked at AA. */
  soft: {
    neutral: 'bg-muted text-foreground',
    primary: 'bg-primary-soft text-primary-soft-foreground',
    danger: 'bg-destructive-soft text-destructive-soft-foreground',
    success: 'bg-success-soft text-success-soft-foreground',
    warning: 'bg-warning-soft text-warning-soft-foreground',
    info: 'bg-info-soft text-info-soft-foreground',
  },
  /** Popover bg + tone-accent border. The "default" subtle look. */
  surface: {
    neutral: 'border-border bg-popover text-popover-foreground',
    primary: 'border-primary/40 bg-popover text-popover-foreground',
    danger: 'border-destructive/40 bg-popover text-popover-foreground',
    success: 'border-success/40 bg-popover text-popover-foreground',
    warning: 'border-warning/40 bg-popover text-popover-foreground',
    info: 'border-info/40 bg-popover text-popover-foreground',
  },
  /** Popover fill with a tone border, set apart from the field fill under an open menu. */
  raised: {
    neutral: 'border-border-strong/60 bg-popover text-popover-foreground',
    primary: 'border-primary/60 bg-popover text-popover-foreground',
    danger: 'border-destructive/60 bg-popover text-popover-foreground',
    success: 'border-success/60 bg-popover text-popover-foreground',
    warning: 'border-warning/60 bg-popover text-popover-foreground',
    info: 'border-info/60 bg-popover text-popover-foreground',
  },
  /** Tone border and text on a clear fill; the text takes the soft foreground for contrast. */
  outline: {
    neutral: 'border-border text-foreground',
    primary: 'border-primary text-primary-soft-foreground',
    danger: 'border-destructive text-destructive-soft-foreground',
    success: 'border-success text-success-soft-foreground',
    warning: 'border-warning text-warning-soft-foreground',
    info: 'border-info text-info-soft-foreground',
  },
  /** Translucent fills with soft foregrounds; custom colours and image backdrops need their own contrast check. */
  glass: {
    neutral: `${GlassFill} text-popover-foreground`,
    primary: 'bg-primary/30 text-primary-soft-foreground',
    danger: 'bg-destructive/30 text-destructive-soft-foreground',
    success: 'bg-success/30 text-success-soft-foreground',
    warning: 'bg-warning/30 text-warning-soft-foreground',
    info: 'bg-info/30 text-info-soft-foreground',
  },
  /** Glass + tone-accent border at 50% alpha. Same foreground reasoning as `glass`. */
  glassOutline: {
    neutral: `border-border/50 ${GlassFill} text-popover-foreground`,
    primary: 'border-primary/50 bg-primary/30 text-primary-soft-foreground',
    danger: 'border-destructive/50 bg-destructive/30 text-destructive-soft-foreground',
    success: 'border-success/50 bg-success/30 text-success-soft-foreground',
    warning: 'border-warning/50 bg-warning/30 text-warning-soft-foreground',
    info: 'border-info/50 bg-info/30 text-info-soft-foreground',
  },
  /** A low-alpha tint with a neutral border and no shadow, for a panel or section band. */
  subtle: {
    neutral: 'border-border bg-muted/30 text-foreground',
    primary: 'border-primary/20 bg-primary-soft/60 text-foreground',
    danger: 'border-destructive/20 bg-destructive-soft/60 text-foreground',
    success: 'border-success/20 bg-success-soft/60 text-foreground',
    warning: 'border-warning/20 bg-warning-soft/60 text-foreground',
    info: 'border-info/20 bg-info-soft/60 text-foreground',
  },
};

/** Maps a data mark's tone to the colour its strokes and fills inherit; marks are graphics, not text. */
export const MarkToneClass: Readonly<Record<MarkTone, string>> = {
  [MarkTone.Primary]: 'text-primary',
  [MarkTone.Success]: 'text-success',
  [MarkTone.Warning]: 'text-warning',
  [MarkTone.Danger]: 'text-destructive',
  [MarkTone.Neutral]: 'text-muted-foreground',
  [MarkTone.Current]: '',
};

import { tv, type VariantProps, type ColorTone, type Size, SurfaceBlur } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';
import type { ChoiceVariant } from '../ChoiceVariant';

/** Contains the box dimensions per size step; `xs` needs a wrapping label for a 24px target. */
export const CheckboxBoxClass: Readonly<Record<Size, string>> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-7 w-7',
};

/** Contains the tick dimensions per size step. */
export const CheckboxIconClass: Readonly<Record<Size, string>> = {
  xs: 'h-2.5 w-2.5',
  sm: 'h-3 w-3',
  md: 'h-3.5 w-3.5',
  lg: 'h-4 w-4',
  xl: 'h-5 w-5',
};

/** Contains the checked look a mixed box takes whatever the input holds, per variant and tone. */
export const CheckboxMixedClass: Readonly<Record<ChoiceVariant, Record<ColorTone, string>>> = {
  solid: {
    primary: 'bg-primary border-primary text-primary-foreground',
    neutral: 'bg-foreground border-foreground text-background',
    danger: 'bg-destructive border-destructive text-destructive-foreground',
    success: 'bg-success border-success text-success-foreground',
    warning: 'bg-warning border-warning text-warning-foreground',
  },
  soft: {
    primary: 'bg-primary text-primary-foreground',
    neutral: 'bg-foreground text-background',
    danger: 'bg-destructive text-destructive-foreground',
    success: 'bg-success text-success-foreground',
    warning: 'bg-warning text-warning-foreground',
  },
  outline: {
    primary: 'bg-primary text-primary-foreground',
    neutral: 'bg-foreground text-background',
    danger: 'bg-destructive text-destructive-foreground',
    success: 'bg-success text-success-foreground',
    warning: 'bg-warning text-warning-foreground',
  },
  ghost: {
    primary: 'bg-primary/10 text-primary',
    neutral: 'bg-muted text-foreground',
    danger: 'bg-destructive/10 text-destructive',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
  },
  /* The glass family keeps its dark glass, as when checked; the dash reads through the white text. */
  glass: {
    primary: 'text-white',
    neutral: 'text-white',
    danger: 'text-white',
    success: 'text-white',
    warning: 'text-white',
  },
  glassSurface: {
    primary: 'text-white border-frost-80',
    neutral: 'text-white border-frost-80',
    danger: 'text-white border-frost-80',
    success: 'text-white border-frost-80',
    warning: 'text-white border-frost-80',
  },
};

/** Contains the read-only look: the muted box and tick and the neutral ring, over every variant and tone. */
export const CheckboxReadOnlyClass =
  'border-input bg-muted text-muted-foreground peer-checked:border-input peer-checked:bg-muted peer-checked:text-muted-foreground peer-focus-visible:ring-1 peer-focus-visible:ring-muted-foreground';

export const checkboxVariants = tv({
  base: 'pointer-events-none grid h-full w-full place-items-center rounded-sm border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1 peer-disabled:opacity-50',
  variants: {
    variant: {
      solid: 'border-input bg-background',
      soft: 'border-transparent',
      outline: 'bg-transparent',
      ghost: 'border-transparent bg-transparent',
      glass: `border-frost-40 bg-shade-40 ${SurfaceBlur.Sm}`,
      glassSurface: `border-frost-60 bg-shade-40 ${SurfaceBlur.Sm}`,
    },
    tone: {
      primary: '',
      neutral: '',
      danger: '',
      success: '',
      warning: '',
    },
  },
  compoundVariants: [
    // === SOLID × tone — bg-background unchecked → tone fill checked ===
    {
      variant: 'solid',
      tone: 'primary',
      class: 'text-primary-foreground peer-checked:border-primary peer-checked:bg-primary',
    },
    {
      variant: 'solid',
      tone: 'neutral',
      class: 'text-background peer-checked:border-foreground peer-checked:bg-foreground',
    },
    {
      variant: 'solid',
      tone: 'danger',
      class: 'text-destructive-foreground peer-checked:border-destructive peer-checked:bg-destructive',
    },
    {
      variant: 'solid',
      tone: 'success',
      class: 'text-success-foreground peer-checked:border-success peer-checked:bg-success',
    },
    {
      variant: 'solid',
      tone: 'warning',
      class: 'text-warning-foreground peer-checked:border-warning peer-checked:bg-warning',
    },

    // === SOFT × tone — soft bg unchecked → strong tone fill checked ===
    {
      variant: 'soft',
      tone: 'primary',
      class:
        'bg-primary-soft text-primary-soft-foreground peer-checked:bg-primary peer-checked:text-primary-foreground',
    },
    {
      variant: 'soft',
      tone: 'neutral',
      class: 'bg-muted text-foreground peer-checked:bg-foreground peer-checked:text-background',
    },
    {
      variant: 'soft',
      tone: 'danger',
      class:
        'bg-destructive-soft text-destructive-soft-foreground peer-checked:bg-destructive peer-checked:text-destructive-foreground',
    },
    {
      variant: 'soft',
      tone: 'success',
      class:
        'bg-success-soft text-success-soft-foreground peer-checked:bg-success peer-checked:text-success-foreground',
    },
    {
      variant: 'soft',
      tone: 'warning',
      class:
        'bg-warning-soft text-warning-soft-foreground peer-checked:bg-warning peer-checked:text-warning-foreground',
    },

    // === OUTLINE × tone — tone border unchecked → tone fill checked ===
    {
      variant: 'outline',
      tone: 'primary',
      class: 'border-primary text-primary peer-checked:bg-primary peer-checked:text-primary-foreground',
    },
    {
      variant: 'outline',
      tone: 'neutral',
      class: 'border-border-strong text-foreground peer-checked:bg-foreground peer-checked:text-background',
    },
    {
      variant: 'outline',
      tone: 'danger',
      class: 'border-destructive text-destructive peer-checked:bg-destructive peer-checked:text-destructive-foreground',
    },
    {
      variant: 'outline',
      tone: 'success',
      class: 'border-success text-success peer-checked:bg-success peer-checked:text-success-foreground',
    },
    {
      variant: 'outline',
      tone: 'warning',
      class: 'border-warning text-warning peer-checked:bg-warning peer-checked:text-warning-foreground',
    },

    // === GHOST × tone — no border/bg unchecked → tone-tinted bg + tone check checked ===
    { variant: 'ghost', tone: 'primary', class: 'text-primary peer-checked:bg-primary/10' },
    { variant: 'ghost', tone: 'neutral', class: 'text-foreground peer-checked:bg-muted' },
    { variant: 'ghost', tone: 'danger', class: 'text-destructive peer-checked:bg-destructive/10' },
    { variant: 'ghost', tone: 'success', class: 'text-success peer-checked:bg-success/10' },
    { variant: 'ghost', tone: 'warning', class: 'text-warning peer-checked:bg-warning/10' },

    // === GLASS × tone: the dark glass stays on check and only the white tick shows, a photo-overlay look. ===
    { variant: 'glass', tone: 'primary', class: 'text-white' },
    { variant: 'glass', tone: 'neutral', class: 'text-white' },
    { variant: 'glass', tone: 'danger', class: 'text-white' },
    { variant: 'glass', tone: 'success', class: 'text-white' },
    { variant: 'glass', tone: 'warning', class: 'text-white' },

    // === GLASS-SURFACE × tone — same as glass, plus white/80 border emphasis on check. ===
    { variant: 'glassSurface', tone: 'primary', class: 'text-white peer-checked:border-frost-80' },
    { variant: 'glassSurface', tone: 'neutral', class: 'text-white peer-checked:border-frost-80' },
    { variant: 'glassSurface', tone: 'danger', class: 'text-white peer-checked:border-frost-80' },
    { variant: 'glassSurface', tone: 'success', class: 'text-white peer-checked:border-frost-80' },
    { variant: 'glassSurface', tone: 'warning', class: 'text-white peer-checked:border-frost-80' },
  ],
  defaultVariants: {
    variant: 'solid',
    tone: 'primary',
  },
});

/* Compile-time lock: enum values ≡ tv axis keys (drift = type error). */
const _assertCheckboxVariant: AssertExact<
  ChoiceVariant,
  NonNullable<VariantProps<typeof checkboxVariants>['variant']>
> = true;
const _assertCheckboxTone: AssertExact<ColorTone, NonNullable<VariantProps<typeof checkboxVariants>['tone']>> = true;
void _assertCheckboxVariant;
void _assertCheckboxTone;

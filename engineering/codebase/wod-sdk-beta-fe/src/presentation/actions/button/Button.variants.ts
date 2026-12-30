import {
  tv,
  Tones,
  CoarseHitArea,
  Shape,
  SurfaceBlur,
  type ColorTone,
  type Size,
  type VariantProps,
} from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the Button visual surface style. */
export const ButtonVariant = {
  /** Refers to an opaque, filled surface. */
  Solid: 'solid',
  /** Refers to a muted/tinted fill. */
  Soft: 'soft',
  /** Refers to a subtle tinted fill + tone-colored border. */
  Surface: 'surface',
  /** Refers to a transparent fill + tone border. */
  Outline: 'outline',
  /** Refers to a borderless, transparent-at-rest button. */
  Ghost: 'ghost',
  /** Refers to a borderless button that reveals a bordered pill on hover/focus. */
  Reveal: 'reveal',
  /** Refers to an inline text link. */
  Link: 'link',
  /** Refers to a translucent glass wash + blur. */
  Glass: 'glass',
  /** Refers to a glass surface with a hairline border. */
  GlassSurface: 'glassSurface',
} as const;

export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant];

/** The pixel size of the `icon` glyph at each size step. */
export const ButtonIconSize: Readonly<Record<Size, number>> = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 };

/** Contains the classes of the parts inside the button's box. */
export const ButtonPartClass = {
  /** A single-line label's clip: it shrinks with the button and lays its children out as the root does. */
  Label: 'flex min-w-0 overflow-clip [align-items:inherit] [justify-content:inherit] [gap:inherit]',
  /** The clip of a wrapper that already holds the label in a span of its own. */
  Clip: 'min-w-0 overflow-clip',
  /** The box two layers share: the label and what overlays it. */
  Stack: 'relative inline-flex items-center justify-center',
  /** The transparent label under a loading spinner. */
  Masked: 'inline-flex items-center gap-2 opacity-0',
  /** The centred layer of the loading spinner. */
  Cover: 'absolute inset-0 inline-flex items-center justify-center',
  /** The resting content of a hover swap. */
  Rest: 'inline-flex items-center justify-center group-hover:invisible group-focus-visible:invisible',
  /** The content a hover or a keyboard focus swaps in. */
  Hover:
    'invisible absolute inset-0 inline-flex items-center justify-center group-hover:visible group-focus-visible:visible',
} as const;

/** The Button's surface: one class set per variant, tone, size and shape. */
export const buttonVariants = tv({
  base: [
    // layout
    'group inline-flex items-center justify-center gap-2',
    // typography
    'font-medium align-middle',
    // borders (forced-colors fallback)
    'border border-transparent',
    'forced-colors:border-[ButtonBorder]',
    // transitions (color only)
    'transition-colors duration-150 ease-out',
    'motion-reduce:transition-none',
    // focus
    'outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    // disabled: the native attribute blocks clicks, and `pointer-events-none` would hide the cursor
    'disabled:opacity-50 disabled:cursor-not-allowed',
    // loading: dimmed and busy, still focusable; the handler swallows clicks
    'data-[state=loading]:opacity-70 data-[state=loading]:cursor-progress',
    // skeleton state — wins over everything; the box keeps its size and radius, motion only when allowed
    'data-[state=skeleton]:bg-muted! data-[state=skeleton]:bg-none! data-[state=skeleton]:shadow-none! data-[state=skeleton]:text-transparent! data-[state=skeleton]:border-transparent! data-[state=skeleton]:cursor-default! data-[state=skeleton]:!pointer-events-none data-[state=skeleton]:motion-safe:animate-pulse',
    'data-[state=skeleton]:[&>*]:!invisible',
    // forced colours repaint the fill and show the label — the placeholder keeps a `GrayText` outline instead
    'data-[state=skeleton]:forced-colors:[forced-color-adjust:none] data-[state=skeleton]:forced-colors:bg-[color:Canvas]! data-[state=skeleton]:forced-colors:outline-1 data-[state=skeleton]:forced-colors:outline-solid data-[state=skeleton]:forced-colors:-outline-offset-1 data-[state=skeleton]:forced-colors:outline-[color:GrayText]',
  ],
  variants: {
    variant: {
      solid: '',
      soft: '',
      surface: '',
      outline: 'bg-transparent',
      ghost: 'bg-transparent',
      // borderless at rest; hover and focus-visible reveal a bordered pill, per tone below
      reveal: 'bg-transparent border-transparent',
      // an inline link keeps its text height and takes no hit area: WCAG 2.5.8 exempts a target in prose
      link: 'bg-transparent h-auto! p-0! rounded-none! underline-offset-4 hover:underline active:underline focus-visible:ring-offset-0',
      // the blur of every tone; the washes are in the compound variants below
      glass: SurfaceBlur.Md,
      glassSurface: `${SurfaceBlur.Md} border-frost-10`,
    },
    tone: {
      primary: '',
      neutral: '',
      danger: '',
      success: '',
      warning: '',
    },
    size: {
      // xs keeps a 24px floor under any `--ui-density-scale` (WCAG 2.5.8)
      xs: 'h-[calc(1.5rem*var(--ui-density-scale,1))] min-h-6 min-w-6 px-[calc(0.5rem*var(--ui-density-scale,1))] text-xs rounded-sm gap-1',
      sm: 'h-[calc(2rem*var(--ui-density-scale,1))] px-[calc(0.75rem*var(--ui-density-scale,1))] text-sm rounded-md gap-1.5',
      md: 'h-[calc(2.5rem*var(--ui-density-scale,1))] px-[calc(1rem*var(--ui-density-scale,1))] text-sm rounded-md gap-2',
      lg: 'h-[calc(3rem*var(--ui-density-scale,1))] px-[calc(1.5rem*var(--ui-density-scale,1))] text-base rounded-lg gap-2',
      xl: 'h-[calc(3.5rem*var(--ui-density-scale,1))] px-[calc(2rem*var(--ui-density-scale,1))] text-base rounded-lg gap-2.5',
    },
    shape: {
      default: '',
      square: 'aspect-square px-0!',
      circle: 'aspect-square px-0! rounded-full!',
      pill: 'rounded-full!',
    },
    fullWidth: {
      true: 'w-full',
      false: '',
    },
    wrap: {
      true: 'whitespace-normal text-start',
      // the root never clips, so the hit area reaches past it; a single-line label clips in its own span
      false: 'whitespace-nowrap',
    },
    // still a tab stop; `relative` anchors the slash and yields to a caller's position class
    unavailable: {
      true: 'relative border-dashed opacity-60 cursor-not-allowed',
      false: '',
    },
  },
  compoundVariants: [
    // === SOLID × tone ===
    {
      variant: 'solid',
      tone: 'primary',
      class: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/95',
    },
    { variant: 'solid', tone: 'neutral', class: 'bg-muted text-foreground hover:bg-muted/80 active:bg-muted/85' },
    {
      variant: 'solid',
      tone: 'danger',
      class: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/95',
    },
    {
      variant: 'solid',
      tone: 'success',
      class: 'bg-success text-success-foreground hover:bg-success/90 active:bg-success/95',
    },
    {
      variant: 'solid',
      tone: 'warning',
      class: 'bg-warning text-warning-foreground hover:bg-warning/90 active:bg-warning/95',
    },

    // === SOFT × tone ===
    {
      variant: 'soft',
      tone: 'primary',
      class: 'bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft/80 active:bg-primary-soft/85',
    },
    { variant: 'soft', tone: 'neutral', class: 'bg-muted/60 text-foreground hover:bg-muted/80 active:bg-muted/85' },
    {
      variant: 'soft',
      tone: 'danger',
      class:
        'bg-destructive-soft text-destructive-soft-foreground hover:bg-destructive-soft/80 active:bg-destructive-soft/85',
    },
    {
      variant: 'soft',
      tone: 'success',
      class: 'bg-success-soft text-success-soft-foreground hover:bg-success-soft/80 active:bg-success-soft/85',
    },
    {
      variant: 'soft',
      tone: 'warning',
      class: 'bg-warning-soft text-warning-soft-foreground hover:bg-warning-soft/80 active:bg-warning-soft/85',
    },

    // a transparent or tinted fill takes `text-{tone}-soft-foreground`: the solid accent is too light as text
    // === SURFACE × tone (subtle tinted bg + visible tone-colored border) ===
    {
      variant: 'surface',
      tone: 'primary',
      class: 'bg-primary/5 border-primary/40 text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    {
      variant: 'surface',
      tone: 'neutral',
      class: 'bg-muted/30 border-border-strong text-foreground hover:bg-muted/50 active:bg-muted/70',
    },
    {
      variant: 'surface',
      tone: 'danger',
      class:
        'bg-destructive/5 border-destructive/40 text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'surface',
      tone: 'success',
      class: 'bg-success/5 border-success/40 text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'surface',
      tone: 'warning',
      class: 'bg-warning/10 border-warning/40 text-warning-soft-foreground hover:bg-warning/15 active:bg-warning/20',
    },

    // === OUTLINE × tone ===
    {
      variant: 'outline',
      tone: 'primary',
      class: 'border-primary/50 text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    {
      variant: 'outline',
      tone: 'neutral',
      class: 'border-border-strong text-foreground hover:bg-muted/50 active:bg-muted/70',
    },
    {
      variant: 'outline',
      tone: 'danger',
      class: 'border-destructive/50 text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'outline',
      tone: 'success',
      class: 'border-success/50 text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'outline',
      tone: 'warning',
      class: 'border-warning/60 text-warning-soft-foreground hover:bg-warning/10 active:bg-warning/15',
    },

    // === GHOST × tone ===
    {
      variant: 'ghost',
      tone: 'primary',
      class: 'text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    { variant: 'ghost', tone: 'neutral', class: 'text-foreground hover:bg-foreground/10 active:bg-foreground/15' },
    {
      variant: 'ghost',
      tone: 'danger',
      class: 'text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'ghost',
      tone: 'success',
      class: 'text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'ghost',
      tone: 'warning',
      class: 'text-warning-soft-foreground hover:bg-warning/10 active:bg-warning/15',
    },

    // === REVEAL × tone: idle text is de-emphasised, hover and focus-visible reveal a bordered pill ===
    {
      variant: 'reveal',
      tone: 'primary',
      class:
        'text-primary-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-primary-soft-foreground active:text-primary-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-primary-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'neutral',
      class:
        'text-muted-foreground hover:border-border active:border-border hover:bg-background hover:text-foreground active:text-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'danger',
      class:
        'text-destructive-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-destructive-soft-foreground active:text-destructive-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-destructive-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'success',
      class:
        'text-success-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-success-soft-foreground active:text-success-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-success-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'warning',
      class:
        'text-warning-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-warning-soft-foreground active:text-warning-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-warning-soft-foreground active:bg-muted/70',
    },

    // === LINK × tone (h/padding/radius cleared by variant) ===
    { variant: 'link', tone: 'primary', class: 'text-primary-soft-foreground' },
    { variant: 'link', tone: 'neutral', class: 'text-foreground' },
    { variant: 'link', tone: 'danger', class: 'text-destructive-soft-foreground' },
    { variant: 'link', tone: 'success', class: 'text-success-soft-foreground' },
    { variant: 'link', tone: 'warning', class: 'text-warning-soft-foreground' },

    // === GLASS / GLASS SURFACE × tone ===
    // neutral is the image overlay: a fixed dark wash and light text
    {
      variant: ['glass', 'glassSurface'],
      tone: 'neutral',
      class: 'bg-shade-45 text-frost-70 hover:bg-shade-65 hover:text-white active:text-white active:bg-shade-75',
    },
    // every other tone takes the shared `Tones.glass` wash and a matching hover and pressed one
    {
      variant: ['glass', 'glassSurface'],
      tone: 'primary',
      class: `${Tones.glass.primary} hover:bg-primary/45 active:bg-primary/55`,
    },
    {
      variant: ['glass', 'glassSurface'],
      tone: 'danger',
      class: `${Tones.glass.danger} hover:bg-destructive/45 active:bg-destructive/55`,
    },
    {
      variant: ['glass', 'glassSurface'],
      tone: 'success',
      class: `${Tones.glass.success} hover:bg-success/45 active:bg-success/55`,
    },
    {
      variant: ['glass', 'glassSurface'],
      tone: 'warning',
      class: `${Tones.glass.warning} hover:bg-warning/45 active:bg-warning/55`,
    },
    // `glassSurface` draws a toned hairline instead of the white one
    { variant: 'glassSurface', tone: 'primary', class: 'border-primary/50' },
    { variant: 'glassSurface', tone: 'danger', class: 'border-destructive/50' },
    { variant: 'glassSurface', tone: 'success', class: 'border-success/50' },
    { variant: 'glassSurface', tone: 'warning', class: 'border-warning/50' },

    // a single-line button shrinks below its label in a tight row; xs keeps its 24px floor
    { wrap: false, size: ['sm', 'md', 'lg', 'xl'], class: 'min-w-0' },

    // === COARSE POINTER === an invisible 44 x 44px `::before` takes the tap; the box keeps its size
    {
      variant: ['solid', 'soft', 'surface', 'outline', 'ghost', 'reveal', 'glass', 'glassSurface'],
      class: `relative ${CoarseHitArea.Before}`,
    },

    // === UNAVAILABLE === last, so the dashed border's colour beats every tone's
    { unavailable: true, class: 'border-current/40' },
    // icon shapes add a `::after` slash that keeps its colour under forced colours
    {
      unavailable: true,
      shape: ['square', 'circle'],
      class:
        'after:pointer-events-none after:absolute after:inset-x-[20%] after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:rotate-45 after:rounded-full after:bg-current after:[forced-color-adjust:none]',
    },
  ],
  defaultVariants: {
    variant: 'solid',
    tone: 'primary',
    size: 'md',
    shape: 'default',
    fullWidth: false,
    wrap: false,
    unavailable: false,
  },
});

export type ButtonVariants = VariantProps<typeof buttonVariants>;

/* Compile-time lock: each enum names exactly the values of its `tv` axis. */
const _assertButtonVariant: AssertExact<
  ButtonVariant,
  NonNullable<VariantProps<typeof buttonVariants>['variant']>
> = true;
const _assertButtonTone: AssertExact<ColorTone, NonNullable<VariantProps<typeof buttonVariants>['tone']>> = true;
const _assertButtonShape: AssertExact<Shape, NonNullable<VariantProps<typeof buttonVariants>['shape']>> = true;
const _assertButtonSize: AssertExact<Size, NonNullable<VariantProps<typeof buttonVariants>['size']>> = true;
void _assertButtonVariant;
void _assertButtonTone;
void _assertButtonShape;
void _assertButtonSize;

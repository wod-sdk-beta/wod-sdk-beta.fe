import { FocusRing, SurfaceBlur, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines when a carousel's arrows show. */
export const CarouselControls = {
  /** Refers to arrows that always show. */
  Always: 'always',
  /** Refers to arrows shown on hover or focus within, and always on a device that cannot hover. */
  Hover: 'hover',
} as const;

export type CarouselControls = (typeof CarouselControls)[keyof typeof CarouselControls];

/** Defines the surface a carousel arrow sits on. */
export const CarouselNavVariant = {
  /** Refers to the page-surface pill with a hairline ring, for arrows over flat content. */
  Surface: 'surface',
  /** Refers to a frosted dark pill with light text, for arrows that must read over any photo. */
  Glass: 'glass',
} as const;

export type CarouselNavVariant = (typeof CarouselNavVariant)[keyof typeof CarouselNavVariant];

/** Defines which way a carousel arrow steps. */
export const CarouselNavDirection = {
  /** Refers to the step back, at the start edge. */
  Prev: 'prev',
  /** Refers to the step forward, at the end edge. */
  Next: 'next',
} as const;

export type CarouselNavDirection = (typeof CarouselNavDirection)[keyof typeof CarouselNavDirection];

/** The arrow's classes; opacity is set here, since a `disabled:` variant cannot outrank a group hover. */
export const carouselNavVariants = tv({
  base: `absolute top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full transition ${FocusRing.Ring} motion-reduce:transition-none`,
  variants: {
    variant: {
      surface: 'bg-background/80 text-foreground shadow ring-1 ring-border hover:bg-background active:bg-background',
      // A fixed dark wash reads over any photo, and turns solid under reduced transparency.
      glass: `border border-frost-20 bg-shade-35 text-white ${SurfaceBlur.Md} hover:bg-shade-55 active:bg-shade-65 [@media(prefers-reduced-transparency:reduce)]:bg-shade-70`,
    },
    controls: {
      always: '',
      // Tailwind applies the hover variant only where the pointer can hover, so `(hover: none)` keeps touch screens.
      hover:
        'opacity-0 group-hover/carousel:opacity-100 group-focus-within/carousel:opacity-100 [@media(hover:none)]:opacity-100',
    },
    isDisabled: {
      true: 'pointer-events-none',
      false: '',
    },
    direction: {
      prev: 'start-2',
      next: 'end-2',
    },
  },
  compoundVariants: [
    { controls: CarouselControls.Always, isDisabled: true, class: 'opacity-40' },
    {
      controls: CarouselControls.Hover,
      isDisabled: true,
      class: 'group-hover/carousel:opacity-40 group-focus-within/carousel:opacity-40 [@media(hover:none)]:opacity-40',
    },
  ],
  defaultVariants: {
    variant: CarouselNavVariant.Surface,
    controls: CarouselControls.Always,
    isDisabled: false,
  },
});

/* Compile-time lock: each enum names exactly the values of its `tv` axis. */
const _assertNavVariant: AssertExact<
  CarouselNavVariant,
  NonNullable<VariantProps<typeof carouselNavVariants>['variant']>
> = true;
const _assertControls: AssertExact<
  CarouselControls,
  NonNullable<VariantProps<typeof carouselNavVariants>['controls']>
> = true;
const _assertNavDirection: AssertExact<
  CarouselNavDirection,
  NonNullable<VariantProps<typeof carouselNavVariants>['direction']>
> = true;
void _assertNavVariant;
void _assertControls;
void _assertNavDirection;

/** The sliding track, which `--carousel-index` moves toward the next slide of either page direction. */
export const CarouselTrackClass =
  'flex translate-x-[calc(var(--carousel-index)*-100%)] transition-transform duration-300 ease-out motion-reduce:transition-none rtl:translate-x-[calc(var(--carousel-index)*100%)]';

/** Contains the classes of the pagination dots. */
export const CarouselDotClass = {
  /** The dot, before its state. */
  Root: `h-1.5 rounded-full bg-border transition-all hover:bg-muted-foreground active:bg-muted-foreground motion-reduce:transition-none ${FocusRing.Ring}`,
  /** The dot of the slide on screen, drawn as a bar. */
  Active: 'w-6 bg-primary hover:bg-primary active:bg-primary',
  /** Every other dot. */
  Idle: 'w-1.5',
} as const;

/** Contains the classes of the clipping frame. */
export const CarouselViewportClass = {
  /** The frame. */
  Root: `relative overflow-hidden rounded-md ${FocusRing.Ring}`,
  /** `pan-y` leaves vertical scroll and pinch zoom to the browser and hands the horizontal stroke to the swipe. */
  Swipeable: 'touch-pan-y touch-pinch-zoom',
} as const;

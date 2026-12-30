import { AbsolutePositionPreset, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the internal visibility-gating mode of an `AnchorLayout`. */
export const AnchorLayoutVisibilityMode = {
  /** Refers to an always-visible overlay. */
  Always: 'always',
  /** Refers to reveal-on-hover (or focus-within) gating. */
  Hover: 'hover',
  /** Refers to reveal-on-focus-within gating. */
  FocusWithin: 'focusWithin',
  /** Refers to mount/unmount gating driven by presence data-state. */
  Presence: 'presence',
} as const;

export type AnchorLayoutVisibilityMode = (typeof AnchorLayoutVisibilityMode)[keyof typeof AnchorLayoutVisibilityMode];

/** Defines the show/hide animation effect of an `AnchorLayout`. */
export const AnchorLayoutTransition = {
  /** Refers to no transition. */
  None: 'none',
  /** Refers to an opacity fade. */
  Fade: 'fade',
  /** Refers to a fade combined with a scale. */
  FadeScale: 'fadeScale',
  /** Refers to a fade combined with an upward slide. */
  FadeSlideUp: 'fadeSlideUp',
  /** Refers to a fade combined with a downward slide. */
  FadeSlideDown: 'fadeSlideDown',
  /** Refers to a fade combined with a leftward slide. */
  FadeSlideLeft: 'fadeSlideLeft',
  /** Refers to a fade combined with a rightward slide. */
  FadeSlideRight: 'fadeSlideRight',
} as const;

export type AnchorLayoutTransition = (typeof AnchorLayoutTransition)[keyof typeof AnchorLayoutTransition];

/** @internal The `position` variant of a raw inset object, whose offsets are inline. */
export const CustomPosition = 'custom';

/** Contains the classes of the overlay by its position, its visibility trigger and its effect. */
export const overlayVariants = tv({
  base: 'absolute',
  variants: {
    position: {
      'top-end': 'top-[var(--ui-overlay-inset,0.5rem)] end-[var(--ui-overlay-inset,0.5rem)]',
      'top-start': 'top-[var(--ui-overlay-inset,0.5rem)] start-[var(--ui-overlay-inset,0.5rem)]',
      'bottom-end': 'bottom-[var(--ui-overlay-inset,0.5rem)] end-[var(--ui-overlay-inset,0.5rem)]',
      'bottom-start': 'bottom-[var(--ui-overlay-inset,0.5rem)] start-[var(--ui-overlay-inset,0.5rem)]',
      top: 'top-[var(--ui-overlay-inset,0.5rem)] left-1/2 -translate-x-1/2',
      bottom: 'bottom-[var(--ui-overlay-inset,0.5rem)] left-1/2 -translate-x-1/2',
      start: 'start-[var(--ui-overlay-inset,0.5rem)] top-1/2 -translate-y-1/2',
      end: 'end-[var(--ui-overlay-inset,0.5rem)] top-1/2 -translate-y-1/2',
      center: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
      [CustomPosition]: '',
    },
    visibilityMode: {
      always: '',
      hover:
        'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-hover:[transition-duration:var(--ui-overlay-enter,200ms)] group-focus-within:[transition-duration:var(--ui-overlay-enter,200ms)]',
      focusWithin:
        'opacity-0 group-focus-within:opacity-100 group-focus-within:[transition-duration:var(--ui-overlay-enter,200ms)]',
      presence: 'data-[state=closed]:opacity-0 data-[state=open]:[transition-duration:var(--ui-overlay-enter,200ms)]',
    },
    transition: {
      none: '',
      fade: 'transition-opacity duration-[var(--ui-overlay-exit,200ms)] ease-out',
      fadeScale: 'transition-[opacity,transform] duration-[var(--ui-overlay-exit,200ms)] ease-out',
      fadeSlideUp: 'transition-[opacity,transform] duration-[var(--ui-overlay-exit,200ms)] ease-out',
      fadeSlideDown: 'transition-[opacity,transform] duration-[var(--ui-overlay-exit,200ms)] ease-out',
      fadeSlideLeft: 'transition-[opacity,transform] duration-[var(--ui-overlay-exit,200ms)] ease-out',
      fadeSlideRight: 'transition-[opacity,transform] duration-[var(--ui-overlay-exit,200ms)] ease-out',
    },
  },
  compoundVariants: [
    // === HOVER mode + transform-bearing transitions ===
    {
      visibilityMode: 'hover',
      transition: 'fadeScale',
      class:
        'scale-95 group-hover:scale-100 group-focus-within:scale-100 ' +
        'motion-reduce:scale-100 motion-reduce:group-hover:scale-100 motion-reduce:group-focus-within:scale-100',
    },
    {
      visibilityMode: 'hover',
      transition: 'fadeSlideUp',
      class:
        'translate-y-1 group-hover:translate-y-0 group-focus-within:translate-y-0 ' +
        'motion-reduce:translate-y-0 motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-within:translate-y-0',
    },
    {
      visibilityMode: 'hover',
      transition: 'fadeSlideDown',
      class:
        '-translate-y-1 group-hover:translate-y-0 group-focus-within:translate-y-0 ' +
        'motion-reduce:translate-y-0 motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-within:translate-y-0',
    },
    {
      visibilityMode: 'hover',
      transition: 'fadeSlideLeft',
      class:
        'translate-x-1 group-hover:translate-x-0 group-focus-within:translate-x-0 ' +
        'motion-reduce:translate-x-0 motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-within:translate-x-0',
    },
    {
      visibilityMode: 'hover',
      transition: 'fadeSlideRight',
      class:
        '-translate-x-1 group-hover:translate-x-0 group-focus-within:translate-x-0 ' +
        'motion-reduce:translate-x-0 motion-reduce:group-hover:translate-x-0 motion-reduce:group-focus-within:translate-x-0',
    },

    // === FOCUS-WITHIN mode + transform-bearing transitions ===
    {
      visibilityMode: 'focusWithin',
      transition: 'fadeScale',
      class: 'scale-95 group-focus-within:scale-100 motion-reduce:scale-100 motion-reduce:group-focus-within:scale-100',
    },
    {
      visibilityMode: 'focusWithin',
      transition: 'fadeSlideUp',
      class:
        'translate-y-1 group-focus-within:translate-y-0 motion-reduce:translate-y-0 motion-reduce:group-focus-within:translate-y-0',
    },
    {
      visibilityMode: 'focusWithin',
      transition: 'fadeSlideDown',
      class:
        '-translate-y-1 group-focus-within:translate-y-0 motion-reduce:translate-y-0 motion-reduce:group-focus-within:translate-y-0',
    },
    {
      visibilityMode: 'focusWithin',
      transition: 'fadeSlideLeft',
      class:
        'translate-x-1 group-focus-within:translate-x-0 motion-reduce:translate-x-0 motion-reduce:group-focus-within:translate-x-0',
    },
    {
      visibilityMode: 'focusWithin',
      transition: 'fadeSlideRight',
      class:
        '-translate-x-1 group-focus-within:translate-x-0 motion-reduce:translate-x-0 motion-reduce:group-focus-within:translate-x-0',
    },

    // === PRESENCE mode (data-state-driven) + transform-bearing transitions ===
    {
      visibilityMode: 'presence',
      transition: 'fadeScale',
      class: 'data-[state=closed]:scale-95 motion-reduce:data-[state=closed]:scale-100',
    },
    {
      visibilityMode: 'presence',
      transition: 'fadeSlideUp',
      class: 'data-[state=closed]:translate-y-1 motion-reduce:data-[state=closed]:translate-y-0',
    },
    {
      visibilityMode: 'presence',
      transition: 'fadeSlideDown',
      class: 'data-[state=closed]:-translate-y-1 motion-reduce:data-[state=closed]:translate-y-0',
    },
    {
      visibilityMode: 'presence',
      transition: 'fadeSlideLeft',
      class: 'data-[state=closed]:translate-x-1 motion-reduce:data-[state=closed]:translate-x-0',
    },
    {
      visibilityMode: 'presence',
      transition: 'fadeSlideRight',
      class: 'data-[state=closed]:-translate-x-1 motion-reduce:data-[state=closed]:translate-x-0',
    },
  ],
  defaultVariants: {
    position: 'top-end',
    visibilityMode: 'always',
    transition: 'none',
  },
});

/* Compile-time lock: the members and the variant keys cannot drift apart. */
type OverlayKeys = VariantProps<typeof overlayVariants>;
const _assertPosition: AssertExact<
  AbsolutePositionPreset | typeof CustomPosition,
  NonNullable<OverlayKeys['position']>
> = true;
const _assertVisibilityMode: AssertExact<AnchorLayoutVisibilityMode, NonNullable<OverlayKeys['visibilityMode']>> = true;
const _assertTransition: AssertExact<AnchorLayoutTransition, NonNullable<OverlayKeys['transition']>> = true;
void _assertPosition;
void _assertVisibilityMode;
void _assertTransition;

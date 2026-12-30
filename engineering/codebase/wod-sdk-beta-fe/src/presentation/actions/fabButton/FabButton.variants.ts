import {
  tv,
  FloatingCorner,
  FloatingCornerClass,
  FocusRing,
  type ControlSize,
  type VariantProps,
} from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the FabButton's visual surface style. */
export const FabButtonVariant = {
  /** Refers to the primary brand-filled surface. */
  Primary: 'primary',
  /** Refers to the neutral card surface with a hairline border. */
  Secondary: 'secondary',
  /** Refers to the destructive / error-filled surface. */
  Danger: 'danger',
} as const;

export type FabButtonVariant = (typeof FabButtonVariant)[keyof typeof FabButtonVariant];

/** The FabButton's surface, size and pinned corner. */
export const fabVariants = tv({
  base: [
    'fixed inline-flex items-center justify-center rounded-full shadow-lg transition-all',
    'hover:shadow-xl active:shadow-xl',
    FocusRing.Ring,
    'disabled:pointer-events-none disabled:opacity-50',
  ],
  variants: {
    variant: {
      primary: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90',
      secondary: 'bg-card text-card-foreground border border-border hover:bg-muted active:bg-muted',
      danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/90',
    },
    size: {
      sm: 'h-10 w-10',
      md: 'h-14 w-14',
      lg: 'h-16 w-16',
    },
    position: FloatingCornerClass,
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
    position: FloatingCorner.BottomEnd,
  },
});

export type FabButtonVariants = VariantProps<typeof fabVariants>;

/* Compile-time lock: each enum names exactly the values of its `tv` axis. */
const _assertFabVariant: AssertExact<FabButtonVariant, NonNullable<FabButtonVariants['variant']>> = true;
const _assertFabSize: AssertExact<ControlSize, NonNullable<FabButtonVariants['size']>> = true;
const _assertFabPosition: AssertExact<FloatingCorner, NonNullable<FabButtonVariants['position']>> = true;
void _assertFabVariant;
void _assertFabSize;
void _assertFabPosition;

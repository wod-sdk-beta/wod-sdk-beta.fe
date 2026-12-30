import { FocusRing, tv, type ControlSize, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the color role of a `LinkItem`. */
export const LinkItemTone = {
  /** Refers to the primary-colored link. */
  Default: 'default',
  /** Refers to a foreground-colored, underline-on-hover link. */
  Subtle: 'subtle',
  /** Refers to a muted link that brightens on hover. */
  Muted: 'muted',
  /** Refers to a link that inherits the surrounding text color. */
  Inherit: 'inherit',
} as const;

export type LinkItemTone = (typeof LinkItemTone)[keyof typeof LinkItemTone];

/** The link recipe: a color role and a text size. */
export const linkVariants = tv({
  base: ['inline-flex items-center rounded-sm transition-colors', FocusRing.Ring],
  variants: {
    tone: {
      /* `text-primary` on a page background can fall under AA contrast; the soft foreground is toned for it. */
      default:
        'text-primary-soft-foreground hover:text-primary-soft-foreground/85 active:text-primary-soft-foreground/85 hover:underline active:underline',
      subtle: 'text-foreground hover:underline active:underline',
      muted: 'text-muted-foreground hover:text-foreground active:text-foreground hover:underline active:underline',
      inherit: 'text-current underline-offset-2 hover:underline active:underline',
    },
    size: {
      sm: 'text-sm',
      md: 'text-base',
      lg: 'text-lg',
    },
  },
  defaultVariants: {
    tone: 'default',
    size: 'md',
  },
});

export type LinkItemVariants = VariantProps<typeof linkVariants>;

/* Compile-time lock: enum values ≡ tv axis keys (drift = type error). */
const _assertLinkTone: AssertExact<LinkItemTone, NonNullable<LinkItemVariants['tone']>> = true;
const _assertLinkSize: AssertExact<ControlSize, NonNullable<LinkItemVariants['size']>> = true;
void _assertLinkTone;
void _assertLinkSize;

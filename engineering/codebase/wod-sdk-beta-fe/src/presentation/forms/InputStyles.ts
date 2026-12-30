// Shared visual primitives for form atoms.

import { tv, type AssertExact, type Size, type VariantProps } from '../../foundation/styles';

/* Read-only takes the muted look, a default cursor and a 1px neutral ring, and stays focusable and selectable. */
export const inputBaseVariants = tv({
  base: 'flex w-full rounded-md bg-field text-foreground placeholder:text-subtle-foreground transition-colors focus-visible:outline-hidden focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 readonly:cursor-default readonly:bg-muted readonly:text-muted-foreground readonly:focus-visible:ring-1',
  variants: {
    /* Under a coarse pointer `sm` and `md` rise to 44px and every size takes 16px text, so iOS never zooms. */
    size: {
      xs: 'h-7 px-2 text-xs pointer-coarse:text-base',
      sm: 'h-8 px-2.5 text-sm pointer-coarse:min-h-11 pointer-coarse:text-base',
      md: 'h-10 px-3 text-sm pointer-coarse:min-h-11 pointer-coarse:text-base',
      lg: 'h-12 px-4 text-base',
    },
    state: {
      default:
        'border-input hover:border-border-strong active:border-border-strong readonly:hover:border-input readonly:active:border-input readonly:focus-visible:ring-muted-foreground',
      invalid: 'border-destructive-soft-foreground focus-visible:ring-destructive-soft-foreground',
    },
    /* Border weight — scale like `size`/`radius`; default `sm` (1px). */
    border: {
      none: 'border-0',
      xs: 'border-[0.5px]',
      sm: 'border',
      md: 'border-2',
      lg: 'border-4',
      xl: 'border-8',
    },
    /* Focus-ring weight — default `md` (2px); `sm` for a hairline focus. */
    ring: {
      none: 'focus-visible:ring-0',
      sm: 'focus-visible:ring-1',
      md: 'focus-visible:ring-2',
      lg: 'focus-visible:ring-4',
    },
  },
  /* A caller that turned the focus ring off keeps it off while the control is read-only. */
  compoundVariants: [{ ring: 'none', class: 'readonly:focus-visible:ring-0' }],
  defaultVariants: {
    size: 'md',
    state: 'default',
    border: 'sm',
    ring: 'md',
  },
});

/** The read-only look without `inputBaseVariants`; it needs `data-readonly` and a `readonly:hover:border-*`. */
export const ReadOnlyLook =
  'readonly:cursor-default readonly:bg-muted readonly:text-muted-foreground readonly:hover:bg-muted readonly:active:bg-muted readonly:focus-visible:ring-1 readonly:focus-visible:ring-muted-foreground';

/** Defines the size steps of a text input and of a picker's trigger. */
export type InputSize = Exclude<Size, typeof Size.Xl>;

/** @internal Defines the validity surface of a form input control. */
export const InputState = {
  /** Refers to the default (valid / untouched) surface. */
  Default: 'default',
  /** Refers to the invalid surface (destructive border + ring). */
  Invalid: 'invalid',
} as const;

export type InputState = (typeof InputState)[keyof typeof InputState];

/** Defines the border-weight step of a form input control. */
export const InputBorder = {
  /** Refers to no border. */
  None: 'none',
  /** Refers to a 0.5px hairline border. */
  Xs: 'xs',
  /** Refers to a 1px border (default). */
  Sm: 'sm',
  /** Refers to a 2px border. */
  Md: 'md',
  /** Refers to a 4px border. */
  Lg: 'lg',
  /** Refers to an 8px border. */
  Xl: 'xl',
} as const;

export type InputBorder = (typeof InputBorder)[keyof typeof InputBorder];

/** Defines the focus-ring-weight step of a form input control. */
export const InputRing = {
  /** Refers to no focus ring. */
  None: 'none',
  /** Refers to a 1px focus ring. */
  Sm: 'sm',
  /** Refers to a 2px focus ring (default). */
  Md: 'md',
  /** Refers to a 4px focus ring. */
  Lg: 'lg',
} as const;

export type InputRing = (typeof InputRing)[keyof typeof InputRing];

/* Compile-time lock: enum values ≡ tv axis keys (drift = type error). */
const _assertInputSize: AssertExact<InputSize, NonNullable<VariantProps<typeof inputBaseVariants>['size']>> = true;
const _assertInputState: AssertExact<InputState, NonNullable<VariantProps<typeof inputBaseVariants>['state']>> = true;
const _assertInputBorder: AssertExact<
  InputBorder,
  NonNullable<VariantProps<typeof inputBaseVariants>['border']>
> = true;
const _assertInputRing: AssertExact<InputRing, NonNullable<VariantProps<typeof inputBaseVariants>['ring']>> = true;
void _assertInputSize;
void _assertInputState;
void _assertInputBorder;
void _assertInputRing;

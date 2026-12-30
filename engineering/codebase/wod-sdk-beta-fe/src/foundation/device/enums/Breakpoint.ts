/** Defines the names of the responsive breakpoints; `TailwindBreakpoints` holds their widths. */
export const Breakpoint = {
  /** Refers to the `sm` breakpoint. */
  Sm: 'sm',
  /** Refers to the `md` breakpoint. */
  Md: 'md',
  /** Refers to the `lg` breakpoint. */
  Lg: 'lg',
  /** Refers to the `xl` breakpoint. */
  Xl: 'xl',
  /** Refers to the `2xl` breakpoint. */
  Xxl: '2xl',
} as const;

export type Breakpoint = (typeof Breakpoint)[keyof typeof Breakpoint];

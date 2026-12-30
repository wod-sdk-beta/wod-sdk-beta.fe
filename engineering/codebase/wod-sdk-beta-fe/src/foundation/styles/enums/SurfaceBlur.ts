/* Provides the names of the SDK's backdrop-blur utilities, so a component reads a blur by member, not by class. */

/** Defines the backdrop-blur axis of `index.css`, added beside a style and off under reduced transparency. */
export const SurfaceBlur = {
  /** Refers to the theme's blur. Reads `--blur` (12px) and `--blur-saturate` (100%). */
  Default: 'surface-blur',
  /** Refers to a 4px blur. Reads Tailwind's `--blur-xs` and `--blur-saturate`. */
  Xs: 'surface-blur-xs',
  /** Refers to an 8px blur. Reads Tailwind's `--blur-sm` and `--blur-saturate`. */
  Sm: 'surface-blur-sm',
  /** Refers to a 12px blur. Reads Tailwind's `--blur-md` and `--blur-saturate`. */
  Md: 'surface-blur-md',
  /** Refers to a 16px blur. Reads Tailwind's `--blur-lg` and `--blur-saturate`. */
  Lg: 'surface-blur-lg',
  /** Refers to a 24px blur. Reads Tailwind's `--blur-xl` and `--blur-saturate`. */
  Xl: 'surface-blur-xl',
  /** Refers to a 40px blur. Reads Tailwind's `--blur-2xl` and `--blur-saturate`. */
  Xxl: 'surface-blur-2xl',
  /** Refers to a 64px blur. Reads Tailwind's `--blur-3xl` and `--blur-saturate`. */
  Xxxl: 'surface-blur-3xl',
} as const;

export type SurfaceBlur = (typeof SurfaceBlur)[keyof typeof SurfaceBlur];

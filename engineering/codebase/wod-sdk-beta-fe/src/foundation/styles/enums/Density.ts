/** Defines the spacing scale set by `data-density`, which rescales spacing but not type. */
export const Density = {
  /** Refers to 87.5% spacing — dense tools and tables. The smallest controls can fall under a 24px target. */
  Compact: 'compact',
  /** Refers to the default spacing. */
  Comfortable: 'comfortable',
  /** Refers to 112.5% spacing — reading and touch-first surfaces. */
  Spacious: 'spacious',
} as const;

export type Density = (typeof Density)[keyof typeof Density];

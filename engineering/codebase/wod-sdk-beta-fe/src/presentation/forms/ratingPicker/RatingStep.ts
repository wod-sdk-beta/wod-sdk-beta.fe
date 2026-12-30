/** Defines the value granularity a rating accepts. */
export const RatingStep = {
  /** Refers to whole marks only: 1, 2, 3. */
  Whole: 1,
  /** Refers to half marks: 0.5, 1, 1.5. */
  Half: 0.5,
} as const;

export type RatingStep = (typeof RatingStep)[keyof typeof RatingStep];

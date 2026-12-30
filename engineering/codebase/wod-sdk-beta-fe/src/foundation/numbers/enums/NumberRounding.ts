/** Defines a rounding direction; a `half` mode settles an exact tie as named. */
export const NumberRounding = {
  /** Refers to rounding away from zero. */
  AwayFromZero: 'awayFromZero',
  /** Refers to rounding toward zero. */
  TowardZero: 'towardZero',
  /** Refers to rounding toward positive infinity. */
  Ceiling: 'ceiling',
  /** Refers to rounding toward negative infinity. */
  Floor: 'floor',
  /** Refers to the nearest, a tie away from zero. */
  HalfAwayFromZero: 'halfAwayFromZero',
  /** Refers to the nearest, a tie toward zero. */
  HalfTowardZero: 'halfTowardZero',
  /** Refers to the nearest, a tie to the even digit. */
  HalfEven: 'halfEven',
  /** Refers to the nearest, a tie toward positive infinity. */
  HalfCeiling: 'halfCeiling',
  /** Refers to the nearest, a tie toward negative infinity. */
  HalfFloor: 'halfFloor',
} as const;

export type NumberRounding = (typeof NumberRounding)[keyof typeof NumberRounding];

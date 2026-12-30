/** Defines which HSV or alpha channel a colour control drives. */
export const ColorChannel = {
  /** Refers to the hue, 0–360 degrees. */
  Hue: 'hue',
  /** Refers to the saturation, 0–1. */
  Saturation: 'saturation',
  /** Refers to the value (brightness), 0–1. */
  Value: 'value',
  /** Refers to the opacity, 0–1. */
  Alpha: 'alpha',
} as const;

export type ColorChannel = (typeof ColorChannel)[keyof typeof ColorChannel];

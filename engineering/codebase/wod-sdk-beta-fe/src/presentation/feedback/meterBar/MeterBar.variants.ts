import { Size, type ControlSize } from '../../../foundation/styles';

/** Defines the threshold zone a meter's value sits in. */
export const MeterZone = {
  /** Refers to a value up to the first threshold. */
  Good: 'good',
  /** Refers to a value up to the second threshold. */
  Warn: 'warn',
  /** Refers to a value past the second threshold. */
  Critical: 'critical',
} as const;

export type MeterZone = (typeof MeterZone)[keyof typeof MeterZone];

/** Contains the track thickness of each step. */
export const MeterTrackClass: Readonly<Record<ControlSize, string>> = {
  [Size.Sm]: 'h-1',
  [Size.Md]: 'h-2',
  [Size.Lg]: 'h-3',
};

/** Contains the fill of each zone. */
export const MeterZoneClass: Readonly<Record<MeterZone, string>> = {
  [MeterZone.Good]: 'bg-success',
  [MeterZone.Warn]: 'bg-warning',
  [MeterZone.Critical]: 'bg-destructive',
};

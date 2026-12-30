import type { Density } from '../../../foundation/styles';

/** Defines the DescriptionGroup row layout. */
export const DescriptionGroupLayout = {
  /** Refers to label and value on the same line. */
  Inline: 'inline',
  /** Refers to the label stacked above its value. */
  Stacked: 'stacked',
} as const;

export type DescriptionGroupLayout = (typeof DescriptionGroupLayout)[keyof typeof DescriptionGroupLayout];

/** Contains the list classes of each layout. */
export const DescriptionLayoutClass: Readonly<Record<DescriptionGroupLayout, string>> = {
  [DescriptionGroupLayout.Inline]: 'grid grid-cols-[max-content_1fr] gap-x-4',
  [DescriptionGroupLayout.Stacked]: 'flex flex-col gap-1',
};

/** Contains the row gap of each density. */
export const DescriptionRowGapClass: Readonly<Record<Density, string>> = {
  compact: 'gap-y-1',
  comfortable: 'gap-y-2',
  spacious: 'gap-y-3',
};

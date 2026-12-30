import type { PickerOption } from '../PickerOption';

/** Defines the hint card of an option. */
export interface PillSelectOptionHint {
  /** The one-line definition under the label. */
  readonly description: string;

  /** The image on top of the card, in place of the option's icon. */
  readonly imageSrc?: string;

  /** The image's alternative text. Default empty, since the label under it already names the option. */
  readonly imageAlt?: string;
}

/** Defines one choice of a `PillSelect`; one without an icon shows its label on its pill. */
export interface PillSelectOption extends PickerOption<string> {
  /** The number of rows this value would match; `0` mutes the option. */
  readonly count?: number;

  /** The hint card of the row and the pill. Without it the pill has the label as its native title. */
  readonly hint?: PillSelectOptionHint;
}

/** Defines what a hint card belongs to. */
export const PillSelectSurface = {
  /** Refers to a chosen option's pill in the field. */
  Pill: 'pill',
  /** Refers to an option's row in the panel. */
  Row: 'row',
} as const;

export type PillSelectSurface = (typeof PillSelectSurface)[keyof typeof PillSelectSurface];

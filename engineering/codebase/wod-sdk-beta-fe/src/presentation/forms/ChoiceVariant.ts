import type { ButtonVariant } from '../actions/button/Button.variants';

/** Defines the surface a two-state control draws, off and on: the `ButtonVariant` members that have both. */
export type ChoiceVariant = Exclude<
  ButtonVariant,
  typeof ButtonVariant.Surface | typeof ButtonVariant.Reveal | typeof ButtonVariant.Link
>;

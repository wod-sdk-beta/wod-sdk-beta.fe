import type { Ref } from 'vue';
import type { Side } from '../../../foundation/styles';

/** Defines one step of a `TourPopover`. */
export interface TourPopoverStep {
  /** A CSS selector, or a template ref holding the element to spotlight. */
  readonly target: string | Ref<HTMLElement | null>;

  /** The heading of the panel; it also names the step in the announcement. */
  readonly title?: string;

  /** The plain body text; the `description` slot draws rich content in its place. */
  readonly description?: string;

  /** The side of the target the panel sits on. Default `bottom`. */
  readonly side?: Side;

  /** Holds Next until the reader clicks inside the spotlighted target. */
  readonly isCompletedByTargetClick?: boolean;

  /** The instruction shown while a required task is incomplete. */
  readonly taskHint?: string;
}

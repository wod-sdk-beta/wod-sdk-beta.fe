/* The group-to-item channel of `RadioGroup`. */
import { inject, type InjectionKey } from 'vue';

/** Defines what a `RadioGroup` hands its items. */
export interface RadioGroupContextValue {
  /** The `name` every item's radio carries. */
  readonly name: () => string;

  /** The id of the form the items submit with, if it is not the one around them. */
  readonly form: () => string | undefined;

  /** Whether `value` is the selection. */
  readonly isSelected: (value: string | undefined) => boolean;

  /** Makes `value` the selection. */
  readonly select: (value: string | undefined) => void;

  /** The group's disabled state. */
  readonly isDisabled: () => boolean | undefined;

  /** The group's read-only state. */
  readonly isReadOnly: () => boolean;

  /** The group's invalid state. */
  readonly isInvalid: () => boolean;

  /** The group's required state: a required radio name asks for one pick in the group. */
  readonly isRequired: () => boolean | undefined;
}

/** Keys the context a `RadioGroup` provides to its items. */
export const RadioGroupKey: InjectionKey<RadioGroupContextValue> = Symbol('wod.radioGroup');

/** Reads the surrounding `RadioGroup`, or `null` when the item stands alone. */
export function useRadioGroup(): RadioGroupContextValue | null {
  return inject(RadioGroupKey, null);
}

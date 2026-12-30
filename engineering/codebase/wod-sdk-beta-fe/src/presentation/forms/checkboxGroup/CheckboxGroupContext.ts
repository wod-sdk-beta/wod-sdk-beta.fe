/* The group-to-item channel of `CheckboxGroup`. */
import { inject, type InjectionKey } from 'vue';

/** Defines what a `CheckboxGroup` hands its items. */
export interface CheckboxGroupContextValue {
  /** The name every ticked item submits under, if the group has one. */
  readonly name: () => string | undefined;

  /** The id of the form the items submit with, if it is not the one around them. */
  readonly form: () => string | undefined;

  /** Whether `value` is selected. */
  readonly isSelected: (value: string | undefined) => boolean;

  /** Adds `value` to the selection, or removes it. */
  readonly toggle: (value: string | undefined) => void;

  /** The group's disabled state. */
  readonly isDisabled: () => boolean | undefined;

  /** The group's read-only state. */
  readonly isReadOnly: () => boolean;

  /** The group's invalid state. */
  readonly isInvalid: () => boolean;
}

/** Keys the context a `CheckboxGroup` provides to its items. */
export const CheckboxGroupKey: InjectionKey<CheckboxGroupContextValue> = Symbol('wod.checkboxGroup');

/** Reads the surrounding `CheckboxGroup`, or `null` when the item stands alone. */
export function useCheckboxGroup(): CheckboxGroupContextValue | null {
  return inject(CheckboxGroupKey, null);
}

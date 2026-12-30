/* The group-to-item channel of `ToggleGroup`: the selection and the item defaults. */
import type { InjectionKey } from 'vue';
import type { ColorTone, Size } from '../../../foundation/styles';
import type { ChoiceVariant } from '../ChoiceVariant';

/** Defines what a `ToggleGroup` hands its items. Its members past `toggle` are live getters. */
export interface ToggleGroupContextValue {
  /** Whether the item carrying `value` is pressed. Always false for an item with no value. */
  readonly isPressed: (value: string | undefined) => boolean;

  /** Presses or releases the item carrying `value`: single mode clears, multiple mode adds or removes. */
  readonly toggle: (value: string | undefined) => void;

  /** The size of an item with none of its own. */
  readonly size?: Size;

  /** The surface of an item with none of its own. */
  readonly variant?: ChoiceVariant;

  /** The tone of an item with none of its own. */
  readonly tone?: ColorTone;

  /** Whether the whole group is disabled; an item cannot undo it. */
  readonly isDisabled: boolean;

  /** Whether the whole group is read-only; an item cannot undo it. */
  readonly isReadOnly: boolean;
}

/** Keys the context a `ToggleGroup` provides to its items. */
export const ToggleGroupKey: InjectionKey<ToggleGroupContextValue> = Symbol('wod.toggleButtonGroup');

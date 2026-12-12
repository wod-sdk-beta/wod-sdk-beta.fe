import { computed, type ComputedRef } from 'vue';
import { useFormControl, type FormControlContextValue } from '../../foundation/primitives';
import { InputState as InputStateValue, type InputState } from './InputStyles';

/** The props every text-like input shares: its own flags, which the surrounding `Field` backs up. */
export interface InputControlProps {
  readonly state?: InputState;
  readonly id?: string;
  readonly isDisabled?: boolean;
  /** @deprecated Use `isDisabled`. */
  readonly disabled?: boolean;
  readonly isRequired?: boolean;
  /** @deprecated Use `isRequired`. */
  readonly required?: boolean;
  readonly isReadOnly?: boolean;
  /** @deprecated Use `isReadOnly`. */
  readonly readonly?: boolean;
  /** @deprecated Use `isReadOnly`. */
  readonly readOnly?: boolean;
}

export interface InputControl {
  /** The surrounding field, or `null` outside one. A live-getter object: read fields off it, never destructure. */
  readonly ctx: FormControlContextValue | null;
  /** The drawn state: the `state` prop, else `invalid` while the field is. */
  readonly finalState: ComputedRef<InputState>;
  readonly inputId: ComputedRef<string | undefined>;
  readonly finalDisabled: ComputedRef<boolean>;
  readonly finalRequired: ComputedRef<boolean | undefined>;
  readonly finalReadOnly: ComputedRef<boolean | undefined>;
  /** `aria-invalid`: `true` when the drawn state is invalid, else absent. */
  readonly isInvalid: ComputedRef<true | undefined>;
  readonly describedBy: ComputedRef<string | undefined>;
  /** The fallthrough attributes the control does not own, bound onto the native element. */
  readonly passthroughAttrs: ComputedRef<Record<string, unknown>>;
}

/**
 * Resolves what a text-like input shows from its props, the surrounding `Field` and its fallthrough attributes: the
 * id, the disabled, required and read-only flags, the drawn state, `aria-invalid` and `aria-describedby`.
 *
 * `owned` names the attributes the control binds itself; the rest are returned as `passthroughAttrs`.
 */
export function useInputControl(
  props: InputControlProps,
  attrs: Record<string, unknown>,
  owned: ReadonlySet<string> = new Set(['class', 'value']),
): InputControl {
  const ctx = useFormControl();
  const finalState = computed(
    () => props.state ?? (ctx?.isInvalid ? InputStateValue.Invalid : InputStateValue.Default),
  );
  return {
    ctx,
    finalState,
    inputId: computed(() => props.id ?? ctx?.id),
    finalDisabled: computed(() => props.isDisabled ?? props.disabled ?? ctx?.isDisabled ?? false),
    finalRequired: computed(() => props.isRequired ?? props.required ?? ctx?.isRequired),
    finalReadOnly: computed(() => props.isReadOnly ?? props.readonly ?? props.readOnly ?? ctx?.isReadOnly),
    isInvalid: computed(() => (finalState.value === InputStateValue.Invalid ? true : undefined)),
    describedBy: computed(() => ctx?.describedBy),
    passthroughAttrs: computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => !owned.has(key)))),
  };
}

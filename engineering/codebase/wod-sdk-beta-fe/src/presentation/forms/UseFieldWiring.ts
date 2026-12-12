import { inject, provide, type InjectionKey } from 'vue';
import { FormControlKey, useFormControl, type FormControlContextValue } from '../../foundation/primitives';

const FieldWiringClaimedKey: InjectionKey<boolean> = Symbol('wod.fieldWiringClaimed');

/**
 * Claims the surrounding `Field`'s id, `aria-labelledby`, `aria-describedby`, invalid and required wiring for the
 * calling control and everything inside it, so the field's id lands on exactly one element.
 *
 * Returns the field context when the caller is the field's control, `undefined` outside a `Field` or when an
 * enclosing control (a `SelectPicker` hosting a `ListboxPicker`, a `DatePicker` hosting a `CalendarPicker`) has
 * already claimed it. The context is a live-getter object: read fields off it, never destructure.
 */
export function useFieldWiring(): FormControlContextValue | undefined {
  const field = useFormControl();
  if (inject(FieldWiringClaimedKey, false)) return undefined;
  provide(FieldWiringClaimedKey, true);
  return field ?? undefined;
}

/** Claims the field's wiring for a host whose own element carries it, so the controls it embeds stay unwired. */
export function claimFieldWiring(): void {
  provide(FieldWiringClaimedKey, true);
}

/**
 * Hides the surrounding `Field`'s wiring from everything below the caller, for a composite that wires its own element
 * and whose inner controls (a search input, number inputs, checkboxes) are sub-controls with their own names.
 *
 * The inner controls keep the field's `isDisabled` and `isReadOnly`, so a disabled or read-only field still locks
 * them, and lose its id, label, description, errors, invalid and required state, so none of them repeats what the
 * caller's element carries. Call it from the same place as {@link useFieldWiring}; outside a `Field` it does nothing
 * beyond the claim.
 */
export function isolateFieldWiring(): void {
  provide(FieldWiringClaimedKey, true);
  const field = useFormControl();
  if (field === null) return;
  provide(FormControlKey, withoutWiring(field));
}

/**
 * A stand-in context that reads the field's two flags live and nothing else. The ids are `undefined` at run time,
 * which every control already reads as "no field id" (`props.id ?? ctx?.id`); the interface types them as `string`
 * because a real `FormControlProvider` always has one.
 */
function withoutWiring(field: FormControlContextValue): FormControlContextValue {
  const noId = undefined as unknown as string;
  return {
    id: noId,
    labelId: noId,
    helperId: noId,
    errorId: noId,
    labelledBy: undefined,
    describedBy: undefined,
    errors: undefined,
    isInvalid: false,
    isRequired: false,
    get isDisabled() {
      return field.isDisabled;
    },
    get isReadOnly() {
      return field.isReadOnly;
    },
    registerChrome: () => () => undefined,
  };
}

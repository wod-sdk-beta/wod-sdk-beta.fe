import { inject, provide, type InjectionKey } from 'vue';
import { FormControlKey, useFormControl, useFormLock, type FormControlContextValue } from '../../foundation/primitives';

const FieldWiringClaimedKey: InjectionKey<boolean> = Symbol('wod.fieldWiringClaimed');

/** Claims the `Field`'s wiring for the caller and all inside it; the first caller gets the context, live getters. */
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

/** Ends a claim from outside: a `Field` inside a host has a control of its own to wire. */
export function openFieldWiring(): void {
  provide(FieldWiringClaimedKey, false);
}

/** Defines the locks a composite hands the controls it embeds. */
export interface FieldLocks {
  readonly isDisabled: boolean;
  readonly isReadOnly: boolean;
}

/** Reads the caller's locks: its `own` flags, else the `Field`'s, with a fieldset's on top; live getters. */
export function useFieldLocks(own: Partial<FieldLocks>): FieldLocks {
  const field = useFormControl();
  const fieldset = useFormLock();
  return {
    get isDisabled() {
      return Boolean(fieldset?.isDisabled) || (own.isDisabled ?? field?.isDisabled ?? false);
    },
    get isReadOnly() {
      return own.isReadOnly ?? field?.isReadOnly ?? false;
    },
  };
}

/** Hides the `Field`'s wiring from everything below the caller, which keeps only the `locks`. */
export function isolateFieldWiring(locks: FieldLocks | null = useFormControl()): void {
  provide(FieldWiringClaimedKey, true);
  if (locks !== null) provide(FormControlKey, withoutWiring(locks));
}

/** Builds a stand-in context of the two locks alone; its ids are `undefined`, which reads as no field id. */
function withoutWiring(locks: FieldLocks): FormControlContextValue {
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
      return locks.isDisabled;
    },
    get isReadOnly() {
      return locks.isReadOnly;
    },
    registerChrome: () => () => undefined,
  };
}

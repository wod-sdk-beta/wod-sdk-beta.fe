import { inject, provide, toValue, type InjectionKey, type MaybeRefOrGetter } from 'vue';

/** Defines the lock a container puts on every control inside it, which only its legend lifts. */
export interface FormLockContextValue {
  readonly isDisabled: boolean;
}

/** @internal A provided lock, which keeps the one that holds outside the container putting it. */
interface ProvidedFormLock extends FormLockContextValue {
  readonly outer: ProvidedFormLock | null;
}

/** @internal Identifies the form-lock context. */
const FormLockKey: InjectionKey<ProvidedFormLock | null> = Symbol('wod.formLock');

/** Reads the lock around the calling component, `null` without one; its field is a live getter. */
export function useFormLock(): FormLockContextValue | null {
  return inject(FormLockKey, null);
}

/** Locks every control below the caller while `isDisabled`, on top of any lock from further out. */
export function provideFormLock(isDisabled: MaybeRefOrGetter<boolean>): void {
  const outer = inject(FormLockKey, null);
  provide(FormLockKey, {
    outer,
    get isDisabled() {
      return Boolean(outer?.isDisabled) || toValue(isDisabled);
    },
  });
}

/** Lifts the nearest container's own lock below the caller, as its `<legend>` does; one further out stays. */
export function liftFormLock(): void {
  const lock = inject(FormLockKey, null);
  if (lock) provide(FormLockKey, lock.outer);
}

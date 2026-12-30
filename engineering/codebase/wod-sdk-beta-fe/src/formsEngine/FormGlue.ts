import { computed, type Ref } from 'vue';

import type { AppArrayApi, AppFieldApi, AppFormState } from './AppForm';
import { ArrayOperationKind } from './enums/ArrayOperationKind';
import type { ArrayOperation } from './Paths';
import type { UnreadableTexts } from './UnreadableTexts';

/* Engine-free live-getter field glue for both adapters, which renders nothing. */

/** The per-field slice `form.field(path)` reads — identity-stable while its members are unchanged. */
export interface FieldSlice {
  readonly value: unknown;
  readonly errors: ReadonlyArray<string>;
  readonly isDirty: boolean;
  readonly isTouched: boolean;
}

/** The per-field write seam an engine hands in. */
export interface FieldOps {
  readonly getState: (path: string) => FieldSlice;
  readonly setValue: (path: string, value: unknown) => void;
  readonly blur: (path: string) => void;
  /** The whole-form `isDisabled` option, read per access. */
  readonly isFormDisabled: () => boolean;
  /** The texts the form's controls cannot read; a field's own stand in place of its errors. */
  readonly unreadable?: UnreadableTexts;
}

/** Builds one path's field API, re-running only its readers when that field changes; `value` is writable. */
export function createFieldApi(path: string, ops: FieldOps): AppFieldApi<unknown> {
  const slice = computed(() => ops.getState(path));
  /* The errors are about the held value, and the field shows something else. */
  const errors = computed(() => {
    const unreadable = ops.unreadable?.messagesAt(path) ?? [];
    return unreadable.length > 0 ? unreadable : slice.value.errors;
  });
  return {
    get value() {
      return slice.value.value;
    },
    set value(next: unknown) {
      ops.setValue(path, next);
    },
    setValue: (value: unknown) => ops.setValue(path, value),
    onBlur: () => ops.blur(path),
    get errors() {
      return errors.value;
    },
    get isDirty() {
      return slice.value.isDirty;
    },
    get isTouched() {
      return slice.value.isTouched;
    },
    get isDisabled() {
      return ops.isFormDisabled();
    },
    reportUnreadable: ops.unreadable && ((text) => ops.unreadable!.report(path, text)),
  };
}

/** Hands out one field API per path, so a slot payload keeps its identity. */
export function createFieldApis(ops: FieldOps): (path: string) => AppFieldApi<unknown> {
  const apis = new Map<string, AppFieldApi<unknown>>();
  return (path) => {
    const existing = apis.get(path);
    if (existing) return existing;
    const api = createFieldApi(path, ops);
    apis.set(path, api);
    return api;
  };
}

/** Whether two slices say the same, message by message. */
function isSameSlice(a: FieldSlice, b: FieldSlice): boolean {
  return (
    Object.is(a.value, b.value) &&
    a.isDirty === b.isDirty &&
    a.isTouched === b.isTouched &&
    a.errors.length === b.errors.length &&
    a.errors.every((message, index) => message === b.errors[index])
  );
}

/** The field slices of an engine's current state. */
export interface FieldSlices {
  /** Reads a path's slice, built once per state; an unchanged one keeps the identity it had before. */
  readonly read: (path: string, build: () => FieldSlice) => FieldSlice;

  /** Starts over for a new state. */
  readonly roll: () => void;
}

/** Caches field slices per engine state. */
export function createFieldSlices(): FieldSlices {
  let current = new Map<string, FieldSlice>();
  let previous = new Map<string, FieldSlice>();
  return {
    read: (path, build) => {
      const cached = current.get(path);
      if (cached) return cached;
      const built = build();
      const before = previous.get(path);
      const slice = before && isSameSlice(before, built) ? before : built;
      current.set(path, slice);
      return slice;
    },
    roll: () => {
      previous = current;
      current = new Map();
    },
  };
}

/** Builds the array helpers of one path over an engine's array operation. */
export function createArrayApi(
  path: string,
  readKeys: (path: string) => ReadonlyArray<string>,
  operate: (path: string, operation: ArrayOperation) => void,
): AppArrayApi {
  return {
    get keys() {
      return readKeys(path);
    },
    push: (value) => operate(path, { kind: ArrayOperationKind.Push, value }),
    insert: (index, value) => operate(path, { kind: ArrayOperationKind.Insert, index, value }),
    remove: (index) => operate(path, { kind: ArrayOperationKind.Remove, index }),
    swap: (indexA, indexB) => operate(path, { kind: ArrayOperationKind.Swap, indexA, indexB }),
    move: (fromIndex, toIndex) => operate(path, { kind: ArrayOperationKind.Move, fromIndex, toIndex }),
  };
}

/** Builds `form.state` with each getter computed alone, so a reader wakes for its own member only. */
export function createFormStateView<TValues extends object>(
  getFormState: () => AppFormState<TValues>,
): AppFormState<TValues> {
  const values = computed(() => getFormState().values);
  const isDirty = computed(() => getFormState().isDirty);
  const isValid = computed(() => getFormState().isValid);
  const isSubmitting = computed(() => getFormState().isSubmitting);
  const isValidating = computed(() => getFormState().isValidating);
  const submitError = computed(() => getFormState().submitError);
  const isSubmitSuccessful = computed(() => getFormState().isSubmitSuccessful);
  return {
    get values() {
      return values.value;
    },
    get isDirty() {
      return isDirty.value;
    },
    get isValid() {
      return isValid.value;
    },
    get isSubmitting() {
      return isSubmitting.value;
    },
    get isValidating() {
      return isValidating.value;
    },
    get submitError() {
      return submitError.value;
    },
    get isSubmitSuccessful() {
      return isSubmitSuccessful.value;
    },
  };
}

/** Builds `form.useFormState`, keeping the previous slice while `isEqual` says nothing changed. */
export function createUseFormState<TValues extends object>(getFormState: () => AppFormState<TValues>) {
  return <TSlice>(
    selector: (state: AppFormState<TValues>) => TSlice,
    isEqual?: (a: TSlice, b: TSlice) => boolean,
  ): Readonly<Ref<TSlice>> => {
    if (!isEqual) return computed(() => selector(getFormState()));
    let cached: { slice: TSlice } | null = null;
    return computed(() => {
      const slice = selector(getFormState());
      if (cached && isEqual(cached.slice, slice)) return cached.slice;
      cached = { slice };
      return slice;
    });
  };
}

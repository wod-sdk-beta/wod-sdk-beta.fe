import { computed, type Ref } from 'vue';

import type { AppFieldApi, AppFormState } from './AppForm';

/*
 * Engine-free field glue — the live-getter factories BOTH adapters build their reactive surface from: a getter reads
 * the engine's `shallowRef` and whoever reads the getter is subscribed. The chrome and the one `FormControlProvider`
 * per field belong to the presentation `Field`, which binds a field from `form.field(path)`; this module renders
 * nothing and never imports presentation.
 */

/** The per-field read slice an engine hands back — both adapters' internal field states satisfy it. */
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
}

/**
 * Builds one path's field API — every member a live getter, so a read inside a template /
 * `computed` subscribes to exactly that field. `value` is writable, which is what makes
 * `v-model="field.value"` bind a control with no handler.
 *
 * EVERY READ GOES THROUGH ONE `computed`, and that is what makes the subscription per-FIELD rather
 * than per-form. An engine commits by replacing one state object, so a raw getter would wake every
 * reader in the form on any commit — the "form-wide re-render" the contract exists to avoid. A
 * `computed` only notifies when its value changes, and `ops.getState` hands back the SAME slice
 * object while nothing about the field moved (both engines cache per-path identity), so a control
 * re-renders on its own edits and sits still through everyone else's.
 *
 * Adapters memoize this per path: the object identity is then stable across commits, so a slot
 * payload does not churn.
 */
export function createFieldApi(path: string, ops: FieldOps): AppFieldApi<unknown> {
  const slice = computed(() => ops.getState(path));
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
      return slice.value.errors;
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
  };
}

/**
 * Builds the `form.state` view — live getters, each backed by its OWN `computed`, so a reader of
 * `state.isSubmitting` wakes when that flag flips and stays asleep through every unrelated commit.
 * `values` is one computed too: it re-emits when the values object is replaced (any field write),
 * which is the granularity a whole-values read can have — narrow further with a `computed` of your
 * own, or with `form.useFormState`.
 */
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

/**
 * Builds `form.useFormState` — a selected slice as a `Ref`. Without `isEqual` it is a plain
 * `computed`. With one, the previous slice is HELD when the comparison says nothing changed:
 * `computed` only ever compares with `Object.is`, so a composite selector (`() => ({a, b})`)
 * would otherwise hand every downstream effect a fresh object on every store commit.
 */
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

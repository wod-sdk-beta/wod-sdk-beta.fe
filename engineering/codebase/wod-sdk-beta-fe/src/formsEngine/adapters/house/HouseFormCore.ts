import { shallowRef, type ShallowRef } from 'vue';

import { deepEqual } from '../../../foundation/collections';
import { fieldIssues } from '../../../foundation/http';
import { AppErrorFactory, type AppError } from '../../../foundation/results';

import type { AppFormOptions, AppFormState, AppFormValidationOptions } from '../../AppForm';
import { createAutoSubmit } from '../../AutoSubmit';
import { createFieldSlices, type FieldSlice } from '../../FormGlue';
import {
  includesValidationPath,
  normalizeErrorMap,
  resolveFieldDisplay,
  untilFormAbort,
  validateFormScope,
  type ErrorMap,
} from '../../FormOperations';
import { snapshotFormValues } from '../../FormSnapshot';
import { ArrayOperationKind } from '../../enums/ArrayOperationKind';
import { SubmitOn } from '../../enums/SubmitOn';
import { ValidateOn } from '../../enums/ValidateOn';
import { getPath, hasPath, mutateRows, remapPathMap, remapPathSet, setPath, type ArrayOperation } from '../../Paths';
import {
  createOptionsMessageResolver,
  parseStandardSchema,
  formParseFailure,
  type FormParseResult,
} from '../../SchemaValidation';
import { createSubmitQueue } from '../../SubmitQueue';
import { createUnreadableTexts, type UnreadableTexts } from '../../UnreadableTexts';
import { defaultMapFieldPath, resolveSubmitFailure, toSubmitError } from '../../SubmitErrors';

/* The house micro-store: one immutable state in a `shallowRef`, with no deep paths or per-field validators. */

const EmptyErrors: ReadonlyArray<string> = Object.freeze([]);
const EmptyMap: ErrorMap = Object.freeze(Object.create(null) as Record<string, ReadonlyArray<string>>);

interface InternalState<TValues extends object> {
  readonly values: TValues;
  /** The dirty baseline — `reset(next)` re-seeds it. */
  readonly baseline: TValues;
  readonly clientErrors: ErrorMap;
  readonly serverErrors: ErrorMap;
  /** Merged per-path messages, client first — rebuilt whenever either source changes. */
  readonly errors: ErrorMap;
  readonly touched: ReadonlySet<string>;
  /** Paths a write reached — never the blur mark `touched` holds. */
  readonly changed: ReadonlySet<string>;
  readonly submitCount: number;
  readonly isSubmitting: boolean;
  readonly isValidating: boolean;
  readonly submitError: AppError | null;
  /** The last completed submit's verdict — `null` until the first attempt completes and after `reset()`. */
  readonly isSubmitSuccessful: boolean | null;
}

/** The native house form instance — what `form.engine` exposes on the house adapter. */
export interface HouseFormEngine<TValues extends object> {
  /** The raw store, whose reads subscribe. */
  readonly state: Readonly<ShallowRef<unknown>>;
  readonly getFormState: () => AppFormState<TValues>;
  readonly getFieldState: (path: string) => FieldSlice;
  readonly setValue: (path: string, value: unknown) => void;
  readonly blurField: (path: string) => void;
  readonly applyArrayOperation: (path: string, operation: ArrayOperation) => void;
  readonly reset: (next?: TValues) => void;
  readonly setFieldErrors: (errors: Record<string, ReadonlyArray<string>>) => void;
  readonly clearSubmitError: () => void;
  readonly submit: () => Promise<boolean>;
  /** Validates without submitting — populates errors, marks touched, resolves client validity. */
  readonly validate: (options?: AppFormValidationOptions<TValues>) => Promise<boolean>;
  readonly cancelSubmit: () => void;
  /** The texts the form's controls cannot read, which hold back a submit. */
  readonly unreadable: UnreadableTexts;
  /** Releases the pending auto-submit timer (`submitOn: 'change'`) on scope teardown. */
  readonly dispose: () => void;
}

function mergeErrors(client: ErrorMap, server: ErrorMap): ErrorMap {
  const clientKeys = Object.keys(client);
  const serverKeys = Object.keys(server);
  if (serverKeys.length === 0) return client;
  if (clientKeys.length === 0) return server;
  const merged: Record<string, ReadonlyArray<string>> = Object.assign(Object.create(null), client);
  for (const key of serverKeys) {
    const existing = merged[key];
    merged[key] = existing ? [...existing, ...(server[key] ?? [])] : (server[key] ?? EmptyErrors);
  }
  return merged;
}

/** Creates the house form store. `getOptions` reads the latest options (`AppFormOptionsSource`). */
export function createHouseFormEngine<TValues extends object, TOutput = TValues>(
  getOptions: () => AppFormOptions<TValues, TOutput>,
): HouseFormEngine<TValues> {
  const initialValues = snapshotFormValues(getOptions().defaultValues);

  const store = shallowRef<InternalState<TValues>>({
    values: initialValues,
    baseline: snapshotFormValues(initialValues),
    clientErrors: EmptyMap,
    serverErrors: EmptyMap,
    errors: EmptyMap,
    touched: new Set<string>(),
    changed: new Set<string>(),
    submitCount: 0,
    isSubmitting: false,
    isValidating: false,
    submitError: null,
    isSubmitSuccessful: null,
  });

  /** The generation `formState` and `slices` belong to — swapped lazily on the first read after a commit. */
  let generation: InternalState<TValues> | null = null;
  let formState: AppFormState<TValues> | null = null;
  const slices = createFieldSlices();
  /** Monotonic guard: only the newest validation run may apply its result (async schemas). */
  let validationEpoch = 0;
  let lifecycleEpoch = 0;
  let requestController = new AbortController();
  let disposed = false;
  /** The form's message resolver, memoized against the `messages` / `labels` option identities. */
  const messageResolver = createOptionsMessageResolver(getOptions);
  const queue = createSubmitQueue<TValues>({
    readValues: () => peek().values,
    readBaseline: () => peek().baseline,
    run: performSubmit,
    signal: () => requestController.signal,
    isDisposed: () => disposed,
  });
  const autoSubmit = createAutoSubmit({
    readMode: () => currentOptions().submitOn,
    readDelayMs: () => currentOptions().submitDebounceMs,
    submit: queue.submit,
  });

  /* A save refused beside an unreadable text runs once the text is gone, even where nothing else changes. */
  const unreadable = createUnreadableTexts(() => {
    if (!disposed && !deepEqual(peek().values, peek().baseline)) autoSubmit.schedule();
  });

  /** The store dependency of every getter below, rolling the cache generation when it moved. */
  function currentState(): InternalState<TValues> {
    const internal = store.value;
    if (generation !== internal) {
      generation = internal;
      formState = null;
      slices.roll();
    }
    return internal;
  }

  /** The untracked read — for the imperative paths (submit, validation, actions), which must never subscribe. */
  function peek(): InternalState<TValues> {
    return store.value;
  }

  function buildFormState(internal: InternalState<TValues>): AppFormState<TValues> {
    return {
      values: internal.values,
      isDirty: !deepEqual(internal.values, internal.baseline),
      isValid: Object.keys(internal.errors).length === 0,
      isSubmitting: internal.isSubmitting,
      isValidating: internal.isValidating,
      submitError: internal.submitError,
      isSubmitSuccessful: internal.isSubmitSuccessful,
    };
  }

  function commit(next: InternalState<TValues>): void {
    if (disposed) return;
    store.value = next;
  }

  function patch(partial: Partial<InternalState<TValues>>): void {
    const next = { ...peek(), ...partial };
    const errorsChanged = partial.clientErrors !== undefined || partial.serverErrors !== undefined;
    commit(errorsChanged ? { ...next, errors: mergeErrors(next.clientErrors, next.serverErrors) } : next);
  }

  function currentOptions(): AppFormOptions<TValues, TOutput> {
    return getOptions();
  }

  function shouldValidateOnChange(): boolean {
    const validateOn = currentOptions().validateOn ?? ValidateOn.Submit;
    // Both `submit` and `blur` re-validate on change after the first attempt.
    return validateOn === ValidateOn.Change || peek().submitCount > 0 || peek().touched.size > 0;
  }

  /** Runs whole-schema validation; sync schemas apply synchronously, async ones flip `isValidating`. */
  function runValidation(
    values = snapshotFormValues(peek().values),
  ): FormParseResult<TOutput> | Promise<FormParseResult<TOutput>> {
    const epoch = ++validationEpoch;
    const schema = currentOptions().schema;
    const apply = (result: FormParseResult<TOutput>): FormParseResult<TOutput> => {
      if (epoch === validationEpoch && deepEqual(values, peek().values)) {
        patch({ clientErrors: normalizeErrorMap(result.ok ? {} : result.failure.fieldErrors), isValidating: false });
      } else if (epoch === validationEpoch) patch({ isValidating: false });
      return result;
    };
    const failed = (): FormParseResult<TOutput> =>
      apply(formParseFailure({ '': [currentOptions().fallbackErrorMessage ?? 'Validation failed'] }));
    try {
      const outcome = schema
        ? parseStandardSchema(schema, snapshotFormValues(values), messageResolver())
        : { ok: true as const, value: snapshotFormValues(values) as unknown as TOutput };
      if (outcome instanceof Promise) {
        patch({ isValidating: true });
        return outcome.then(apply, failed);
      }
      return apply(outcome);
    } catch {
      return failed();
    }
  }

  function getFieldState(path: string): FieldSlice {
    const state = currentState();
    return slices.read(path, () => {
      const value = getPath(state.values, path);
      const { isTouched, showsClientErrors } = resolveFieldDisplay(path, state, currentOptions().validateOn);
      // Validation is form-wide; display follows the field's own marks. Server messages always display.
      const client = showsClientErrors ? (state.clientErrors[path] ?? EmptyErrors) : EmptyErrors;
      const server = state.serverErrors[path] ?? EmptyErrors;
      return {
        value,
        errors: server.length === 0 ? client : client.length === 0 ? server : [...client, ...server],
        isDirty: !deepEqual(value, getPath(state.baseline, path)),
        isTouched,
      };
    });
  }

  function setValue(path: string, value: unknown): void {
    const state = peek();
    // Server messages clear on the next change to the field (contract JSDoc).
    const serverErrors = Object.prototype.hasOwnProperty.call(state.serverErrors, path)
      ? Object.fromEntries(Object.entries(state.serverErrors).filter(([key]) => key !== path))
      : state.serverErrors;
    patch({
      values: setPath(state.values, path, snapshotFormValues(value)),
      serverErrors,
      changed: state.changed.has(path) ? state.changed : new Set(state.changed).add(path),
    });
    if (shouldValidateOnChange()) void runValidation();
    autoSubmit.schedule();
  }

  function blurField(path: string): void {
    const state = peek();
    if (!state.touched.has(path)) {
      const touched = new Set(state.touched);
      touched.add(path);
      patch({ touched });
    }
    const options = currentOptions();
    if ((options.validateOn ?? ValidateOn.Submit) === ValidateOn.Blur) void runValidation();
    if ((options.submitOn ?? SubmitOn.Manual) === SubmitOn.Blur) void queue.submit();
  }

  function applyArrayOperation(path: string, operation: ArrayOperation): void {
    const state = peek();
    const current = getPath(state.values, path);
    const rows: Array<unknown> = Array.isArray(current) ? [...(current as Array<unknown>)] : [];
    mutateRows(
      rows,
      operation.kind === ArrayOperationKind.Push || operation.kind === ArrayOperationKind.Insert
        ? { ...operation, value: snapshotFormValues(operation.value) }
        : operation,
    );
    patch({
      values: setPath(state.values, path, rows),
      // Row-scoped errors + touched marks follow their rows (insert/remove/swap/move reindex).
      clientErrors: remapPathMap(state.clientErrors, path, operation),
      serverErrors: remapPathMap(state.serverErrors, path, operation),
      touched: remapPathSet(state.touched, path, operation),
      changed: remapPathSet(new Set(state.changed).add(path), path, operation),
    });
    unreadable.move(path, operation);
    if (shouldValidateOnChange()) void runValidation();
    autoSubmit.schedule();
  }

  function reset(next?: TValues): void {
    validationEpoch += 1;
    lifecycleEpoch += 1;
    requestController.abort();
    requestController = new AbortController();
    autoSubmit.cancel(); // a reset/prefill never auto-submits
    const values = snapshotFormValues(next ?? peek().baseline);
    commit({
      values,
      baseline: snapshotFormValues(values),
      clientErrors: EmptyMap,
      serverErrors: EmptyMap,
      errors: EmptyMap,
      touched: new Set<string>(),
      changed: new Set<string>(),
      submitCount: 0,
      isSubmitting: false,
      isValidating: false,
      submitError: null,
      isSubmitSuccessful: null,
    });
  }

  function setFieldErrorsAction(errors: Record<string, ReadonlyArray<string>>): void {
    patch({ serverErrors: normalizeErrorMap(errors) });
  }

  function clearSubmitError(): void {
    if (peek().submitError !== null) patch({ submitError: null });
  }

  async function performSubmit(values: TValues): Promise<boolean> {
    if (disposed || currentOptions().isDisabled) return false;
    const epoch = lifecycleEpoch;
    const signal = requestController.signal;
    const isCurrent = (): boolean => !disposed && epoch === lifecycleEpoch;
    patch({ submitCount: peek().submitCount + 1, serverErrors: EmptyMap, submitError: null, isSubmitSuccessful: null });
    const parsed = await runValidation(values);
    if (!isCurrent()) return false;
    if (!parsed.ok || unreadable.has()) {
      patch({ isSubmitSuccessful: false });
      return false;
    }
    const options = currentOptions();
    /** Lands a failed submit on the fields that still hold what was sent; the rest becomes the form error. */
    const applyFailure = (failure: AppError): void => {
      const resolution = resolveSubmitFailure(
        failure,
        options.mapSubmitError ?? fieldIssues,
        options.mapFieldPath ?? defaultMapFieldPath,
        (path) => hasPath(values, path) && deepEqual(getPath(values, path), getPath(peek().values, path)),
        messageResolver(),
      );
      patch({ serverErrors: normalizeErrorMap(resolution.fieldErrors), submitError: resolution.submitError });
    };
    patch({ isSubmitting: true });
    let successful = false;
    try {
      const result = await untilFormAbort(options.onSubmit(parsed.value, { signal }), signal, {
        ok: false,
        failure: AppErrorFactory.cancelled(),
      });
      successful = result.ok;
      if (isCurrent() && result.ok) patch({ baseline: values });
      else if (isCurrent() && !result.ok) applyFailure(result.failure);
    } catch (error) {
      if (isCurrent()) applyFailure(toSubmitError(error, options.fallbackErrorMessage));
    } finally {
      if (isCurrent()) patch({ isSubmitting: false, isSubmitSuccessful: successful });
    }
    return successful && isCurrent();
  }

  /** Validates without submitting, marking every field touched; server errors stay. */
  async function validate(options?: AppFormValidationOptions<TValues>): Promise<boolean> {
    if (disposed) return false;
    if (options) {
      const epoch = ++validationEpoch;
      const lifecycle = lifecycleEpoch;
      const values = snapshotFormValues(peek().values);
      const touched = new Set(peek().touched);
      for (const path of options.fields ?? Object.keys(values)) touched.add(path);
      patch({ touched, isValidating: true });
      const errors = await untilFormAbort(
        validateFormScope(
          values,
          options,
          currentOptions().schema,
          messageResolver(),
          currentOptions().fallbackErrorMessage ?? 'Validation failed',
        ),
        requestController.signal,
        {},
      );
      if (epoch !== validationEpoch || lifecycle !== lifecycleEpoch || disposed) return false;
      if (!deepEqual(values, peek().values)) {
        patch({ isValidating: false });
        return false;
      }
      const retained = Object.fromEntries(
        Object.entries(peek().clientErrors).filter(([path]) => !includesValidationPath(path, options.fields)),
      );
      patch({ clientErrors: Object.assign(Object.create(null), retained, errors), isValidating: false });
      return Object.keys(errors).length === 0 && !unreadable.has(options.fields);
    }
    if (peek().submitCount === 0) patch({ submitCount: 1 });
    const lifecycle = lifecycleEpoch;
    const values = snapshotFormValues(peek().values);
    const result = await untilFormAbort(Promise.resolve(runValidation(values)), requestController.signal, null);
    return (
      !disposed &&
      lifecycle === lifecycleEpoch &&
      deepEqual(values, peek().values) &&
      result !== null &&
      result.ok &&
      !unreadable.has()
    );
  }

  // Validates on mount when asked, without marking fields touched.
  if (currentOptions().validateOnMount) void runValidation();

  return {
    state: store,
    getFormState: () => {
      const internal = currentState();
      formState ??= buildFormState(internal);
      return formState;
    },
    getFieldState,
    setValue,
    blurField,
    applyArrayOperation,
    reset,
    setFieldErrors: setFieldErrorsAction,
    clearSubmitError,
    submit: queue.submit,
    validate,
    unreadable,
    cancelSubmit: () => {
      lifecycleEpoch += 1;
      validationEpoch += 1;
      requestController.abort();
      requestController = new AbortController();
      autoSubmit.cancel();
      patch({
        isSubmitting: false,
        isValidating: false,
        submitError: AppErrorFactory.cancelled(),
        isSubmitSuccessful: false,
      });
    },
    dispose: () => {
      requestController.abort();
      disposed = true;
      lifecycleEpoch += 1;
      validationEpoch += 1;
      autoSubmit.cancel();
    },
  };
}

import { createFormArrayIdentity } from '../../FormArrayIdentity';
import { onMounted, onScopeDispose, shallowRef, toValue, type ShallowRef } from 'vue';

import {
  revalidateLogic,
  useForm,
  type DeepKeys,
  type FormApi,
  type FormAsyncValidateOrFn,
  type FormOptions,
  type FormValidateAsyncFn,
  type VueFormApi,
} from '@tanstack/vue-form';

import { deepEqual } from '../../../foundation/collections';
import { fieldIssues } from '../../../foundation/http';
import { AppErrorFactory, type AppError } from '../../../foundation/results';
import type { ResolveValidationMessage } from '../../../foundation/validators';

import type {
  AppForm,
  AppFormOptions,
  AppFormOptionsSource,
  AppFormState,
  AppFormValidationOptions,
} from '../../AppForm';
import { createAutoSubmit } from '../../AutoSubmit';
import {
  includesValidationPath,
  resolveFieldDisplay,
  submitWithFocus,
  untilFormAbort,
  validateFormScope,
} from '../../FormOperations';
import { snapshotFormValues } from '../../FormSnapshot';
import {
  createArrayApi,
  createFieldApis,
  createFieldSlices,
  createFormStateView,
  createUseFormState,
  type FieldSlice,
} from '../../FormGlue';
import { getPath, hasPath, type ArrayOperation } from '../../Paths';
import {
  createOptionsMessageResolver,
  parseStandardSchema,
  formParseFailure,
  type FormParseResult,
} from '../../SchemaValidation';
import { createSubmitQueue } from '../../SubmitQueue';
import { defaultMapFieldPath, resolveSubmitFailure, toSubmitError } from '../../SubmitErrors';
import { createUnreadableTexts, withUnreadable } from '../../UnreadableTexts';

import { createTanstackFormOverlay, type TanstackFormOverlay, type TanstackOverlayState } from './TanstackFormOverlay';
import { DomEvent } from '../../../foundation/dom/enums/DomEvent';
import { ArrayOperationKind } from '../../enums/ArrayOperationKind';
import { SubmitOn } from '../../enums/SubmitOn';
import { ValidateOn } from '../../enums/ValidateOn';

/* The default adapter over `@tanstack/vue-form`, with the overlay holding what TanStack models differently. */

/** The native TanStack form instance the adapter builds — what `form.engine` exposes. */
export type TanstackFormEngine<TValues extends object> = FormApi<
  TValues,
  undefined, // onMount
  undefined, // onChange
  undefined, // onChangeAsync
  undefined, // onBlur
  undefined, // onBlurAsync
  undefined, // onSubmit
  undefined, // onSubmitAsync
  undefined, // onDynamic
  FormAsyncValidateOrFn<TValues>, // onDynamicAsync — the adapter's schema bridge
  undefined, // onServer
  never // submitMeta
> &
  VueFormApi<
    TValues,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    FormAsyncValidateOrFn<TValues>,
    undefined,
    never
  >;

type TanstackFormOptions<TValues extends object> = FormOptions<
  TValues,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  FormAsyncValidateOrFn<TValues>,
  undefined,
  never
>;

const EmptyMessages: ReadonlyArray<string> = Object.freeze([]);

/** Puts root-path issues on the form and the rest on their fields, in TanStack's error shape. */
function toEngineValidationError(errors: Record<string, ReadonlyArray<string>>): unknown {
  const paths = Object.keys(errors);
  if (paths.length === 0) return undefined;
  const fields: Record<string, ReadonlyArray<string>> = Object.create(null);
  let form: ReadonlyArray<string> | undefined;
  for (const path of paths) {
    if (path === '') form = errors[path];
    else fields[path] = errors[path] ?? [];
  }
  return form ? { form, fields } : { fields };
}

/** Flattens TanStack field errors, strings, arrays or issue objects, to messages. */
function toMessages(errors: ReadonlyArray<unknown> | undefined): ReadonlyArray<string> {
  if (!errors || errors.length === 0) return EmptyMessages;
  const messages: Array<string> = [];
  const visit = (error: unknown): void => {
    if (error === null || error === undefined) return;
    if (typeof error === 'string') {
      messages.push(error);
      return;
    }
    if (Array.isArray(error)) {
      for (const entry of error) visit(entry);
      return;
    }
    if (typeof error === 'object' && typeof (error as { message?: unknown }).message === 'string') {
      messages.push((error as { message: string }).message);
    }
  };
  for (const error of errors) visit(error);
  return messages.length > 0 ? messages : EmptyMessages;
}

/** The minimal structural view of TanStack form state the reader consumes (loose string paths). */
interface EngineStateView {
  readonly values: unknown;
  readonly isValid: boolean;
  readonly isValidating: boolean;
  readonly isFormValidating: boolean;
  readonly fieldMeta: Partial<Record<string, { readonly errors: ReadonlyArray<unknown> }>>;
}

/** Mirrors TanStack's store into a `shallowRef`, not through `readonly`, so identity compares hold. */
function bridgeStore<TValues extends object>(engine: TanstackFormEngine<TValues>): ShallowRef<EngineStateView> {
  const snapshot = shallowRef(engine.store.state as unknown as EngineStateView);
  const subscription = engine.store.subscribe((next) => {
    snapshot.value = next as unknown as EngineStateView;
  });
  onScopeDispose(() => subscription.unsubscribe(), true);
  return snapshot;
}

interface CombinedReader<TValues extends object> {
  readonly getFormState: () => AppFormState<TValues>;
  readonly getFieldState: (path: string) => FieldSlice;
}

/** Derives contract state from both stores, keeping unchanged field slices identical. */
function createCombinedReader<TValues extends object>(
  snapshot: ShallowRef<EngineStateView>,
  overlay: TanstackFormOverlay<TValues>,
  getValidateOn: () => AppFormOptions<TValues>['validateOn'],
): CombinedReader<TValues> {
  let generation: { tan: EngineStateView; ov: TanstackOverlayState<TValues> } | null = null;
  let formState: AppFormState<TValues> | null = null;
  const slices = createFieldSlices();

  function currentGeneration(): { tan: EngineStateView; ov: TanstackOverlayState<TValues> } {
    const tan = snapshot.value;
    const ov = overlay.state.value;
    if (generation && generation.tan === tan && generation.ov === ov) return generation;
    generation = { tan, ov };
    formState = null;
    slices.roll();
    return generation;
  }

  return {
    getFormState: () => {
      const { tan, ov } = currentGeneration();
      formState ??= {
        values: tan.values as TValues,
        isDirty: !deepEqual(tan.values, ov.baseline),
        // Client validity is engine-native; the server-error overlay holds it false too.
        isValid:
          (ov.scopedErrors === null
            ? tan.isValid
            : Object.keys(ov.scopedErrors).length === 0 &&
              Object.entries(tan.fieldMeta).every(
                ([path, meta]) => includesValidationPath(path, ov.scopedFields) || !meta?.errors.length,
              )) && Object.keys(ov.serverErrors).length === 0,
        isSubmitting: ov.isSubmitting,
        // `isValidating` counts field validators only, so the form-level flag is merged.
        isValidating: tan.isFormValidating || tan.isValidating || ov.isScopeValidating,
        submitError: ov.submitError,
        isSubmitSuccessful: ov.isSubmitSuccessful,
      };
      return formState;
    },
    getFieldState: (path) => {
      const { tan, ov } = currentGeneration();
      return slices.read(path, () => {
        const value = getPath(tan.values, path);
        const { isTouched, showsClientErrors } = resolveFieldDisplay(path, ov, getValidateOn());
        // Validation is form-wide; display follows the field's own marks. Server messages always display.
        const clientMessages = !showsClientErrors
          ? EmptyMessages
          : ov.scopedErrors !== null && includesValidationPath(path, ov.scopedFields)
            ? (ov.scopedErrors[path] ?? EmptyMessages)
            : toMessages(tan.fieldMeta[path]?.errors);
        const serverMessages = ov.serverErrors[path] ?? EmptyMessages;
        return {
          value,
          // Client + server messages merged, client first (contract JSDoc).
          errors:
            serverMessages.length === 0
              ? clientMessages
              : clientMessages.length === 0
                ? serverMessages
                : [...clientMessages, ...serverMessages],
          isDirty: !deepEqual(value, getPath(ov.baseline, path)),
          isTouched,
        };
      });
    },
  };
}

interface AdapterPrelude<TValues extends object, TOutput> {
  readonly getOptions: () => AppFormOptions<TValues, TOutput>;
  readonly overlay: TanstackFormOverlay<TValues>;
  readonly tanstackOptions: TanstackFormOptions<TValues>;
  readonly parseValues: (values: TValues, fresh?: boolean) => Promise<FormParseResult<TOutput>>;
  /** The form's message resolver, memoized against the `messages` / `labels` option identities. */
  readonly messageResolver: () => ResolveValidationMessage;
  readonly bindValues: (read: () => TValues) => void;
}

/** Builds the overlay + the stable TanStack options (all callbacks read the latest options through `getOptions`). */
function createAdapterPrelude<TValues extends object, TOutput>(
  getOptions: () => AppFormOptions<TValues, TOutput>,
): AdapterPrelude<TValues, TOutput> {
  let readCurrentValues: (() => TValues) | null = null;
  const initialOptions = getOptions();
  const initialValues = snapshotFormValues(initialOptions.defaultValues);
  const overlay = createTanstackFormOverlay<TValues>(snapshotFormValues(initialValues));
  const messageResolver = createOptionsMessageResolver(getOptions);

  let cached: {
    values: TValues;
    schema: AppFormOptions<TValues, TOutput>['schema'];
    resolver: ResolveValidationMessage;
    result: Promise<FormParseResult<TOutput>>;
  } | null = null;
  const parseValues = (values: TValues, fresh = false): Promise<FormParseResult<TOutput>> => {
    const schema = getOptions().schema;
    const resolver = messageResolver();
    if (
      !fresh &&
      cached !== null &&
      deepEqual(cached.values, values) &&
      cached.schema === schema &&
      cached.resolver === resolver
    )
      return cached.result;
    const snapshot = snapshotFormValues(values);
    const result: Promise<FormParseResult<TOutput>> = Promise.resolve()
      .then(() =>
        schema
          ? parseStandardSchema(schema, snapshot, resolver)
          : { ok: true as const, value: snapshot as unknown as TOutput },
      )
      .catch((): FormParseResult<TOutput> => {
        // A schema that threw said nothing about these values, so the next look at them asks it again.
        if (cached?.result === result) cached = null;
        return formParseFailure({ '': [getOptions().fallbackErrorMessage ?? 'Validation failed'] });
      });
    cached = { values: snapshotFormValues(values), schema, resolver, result };
    return result;
  };

  const tanstackOptions: TanstackFormOptions<TValues> = {
    defaultValues: initialValues,
    onSubmit: async ({ value }) => {
      // `isSubmitting` spans only the app's submit; failures reach `handleSubmit`'s catch.
      overlay.setSubmitting(true);
      try {
        const parsed = await parseValues(value, true);
        if (!parsed.ok) return;
        const result = await getOptions().onSubmit(parsed.value, { signal: new AbortController().signal });
        // Reached only when validation passed and the submit resolved.
        overlay.setSubmitSuccessful(result.ok);
      } finally {
        overlay.setSubmitting(false);
      }
    },
  };

  const validateWithSchema: FormValidateAsyncFn<TValues> = async ({ value, signal }) => {
    overlay.setScope(null);
    const snapshot = snapshotFormValues(value);
    const result = await untilFormAbort(parseValues(snapshot), signal, null);
    if (!result || (readCurrentValues && !deepEqual(snapshot, readCurrentValues()))) return undefined;
    return toEngineValidationError(result.ok ? {} : result.failure.fieldErrors);
  };
  tanstackOptions.validators = { onDynamicAsync: validateWithSchema };
  tanstackOptions.validationLogic = (props) => {
    const { submitCount, touched } = overlay.getState();
    // Under `blur` a blur always validates, as in the house engine.
    const mode =
      props.event.type === DomEvent.Blur && initialOptions.validateOn === ValidateOn.Blur
        ? ValidateOn.Blur
        : submitCount > 0 || touched.size > 0
          ? ValidateOn.Change
          : (initialOptions.validateOn ?? ValidateOn.Submit);
    return revalidateLogic({ mode, modeAfterSubmission: ValidateOn.Change })(props);
  };

  return {
    getOptions,
    overlay,
    tanstackOptions,
    messageResolver,
    parseValues,
    bindValues: (read) => {
      readCurrentValues = read;
    },
  };
}

/** What `buildAppForm` returns — the contract surface plus the teardown the adapter's own timer needs. */
interface BuiltForm<TValues extends object> {
  readonly form: AppForm<TValues, TanstackFormEngine<TValues>>;
  /** Validates the whole form once without touching a field: the `validateOnMount` pass. */
  readonly seedValidity: () => Promise<boolean>;
  /** Releases the pending `submitOn: 'change'` debounce timer on scope teardown. */
  readonly dispose: () => void;
}

/** Builds the stable contract surface over the TanStack engine + overlay pair. */
function buildAppForm<TValues extends object, TOutput>(
  engine: TanstackFormEngine<TValues>,
  prelude: AdapterPrelude<TValues, TOutput>,
): BuiltForm<TValues> {
  const { getOptions, overlay, tanstackOptions, messageResolver, parseValues } = prelude;
  let lifecycleEpoch = 0;
  let validationEpoch = 0;
  let focusEpoch = 0;
  let requestController = new AbortController();
  let disposed = false;
  const reader = createCombinedReader(bridgeStore(engine), overlay, () => getOptions().validateOn);
  const identity = createFormArrayIdentity(() => engine.store.state.values);
  const queue = createSubmitQueue<TValues>({
    readValues: () => engine.store.state.values,
    readBaseline: () => overlay.getState().baseline,
    run: performSubmit,
    signal: () => requestController.signal,
    isDisposed: () => disposed,
  });
  const autoSubmit = createAutoSubmit({
    readMode: () => getOptions().submitOn,
    readDelayMs: () => getOptions().submitDebounceMs,
    submit: queue.submit,
  });

  /* A save refused beside an unreadable text runs once the text is gone, even where nothing else changes. */
  const unreadable = createUnreadableTexts(() => {
    if (!disposed && !deepEqual(engine.store.state.values, overlay.getState().baseline)) autoSubmit.schedule();
  });
  const getFormState = withUnreadable(reader.getFormState, unreadable);

  // ── Submit path shared by `handleSubmit` + auto-submit (validate → onSubmit → map failure) ─────
  /** Resolves a thrown submit failure onto the overlay (matched paths → fields, remainder → banner). */
  function applySubmitFailure(error: AppError, submittedValues = engine.store.state.values): void {
    const options = getOptions();
    const values = engine.store.state.values;
    overlay.applySubmitFailure(
      resolveSubmitFailure(
        error,
        options.mapSubmitError ?? fieldIssues,
        options.mapFieldPath ?? defaultMapFieldPath,
        (path) => hasPath(submittedValues, path) && deepEqual(getPath(submittedValues, path), getPath(values, path)),
        messageResolver(),
      ),
    );
  }

  /** Overtakes every pending validation, a scoped gate's `isValidating` included; returns the new epoch. */
  function beginFullValidation(): number {
    overlay.setScope(null);
    overlay.setScopeValidating(false);
    return ++validationEpoch;
  }

  async function performSubmit(values: TValues): Promise<boolean> {
    if (disposed || getOptions().isDisabled) return false;
    const epoch = lifecycleEpoch;
    const signal = requestController.signal;
    const isCurrent = (): boolean => !disposed && epoch === lifecycleEpoch;
    beginFullValidation();
    overlay.beginSubmitAttempt();
    // Its validator reuses this parse, so a transforming or async schema runs once.
    const parsing = parseValues(values, true);
    await engine.validate('submit');
    const parsed = await parsing;
    if (!isCurrent()) return false;
    if (!parsed.ok || unreadable.has()) {
      overlay.setSubmitSuccessful(false);
      return false;
    }
    overlay.setSubmitting(true);
    let successful = false;
    try {
      const result = await untilFormAbort(getOptions().onSubmit(parsed.value, { signal }), signal, {
        ok: false,
        failure: AppErrorFactory.cancelled(),
      });
      successful = result.ok;
      if (isCurrent() && result.ok) overlay.setBaseline(values);
      else if (isCurrent() && !result.ok) applySubmitFailure(result.failure, values);
    } catch (error) {
      if (isCurrent()) applySubmitFailure(toSubmitError(error, getOptions().fallbackErrorMessage), values);
    } finally {
      if (isCurrent()) overlay.setSubmitting(false);
      if (isCurrent()) overlay.setSubmitSuccessful(successful);
    }
    return successful && isCurrent();
  }

  /** Validate without submitting — marks touched, runs the whole-form schema, resolves client validity. */
  async function validate(options?: AppFormValidationOptions<TValues>, isSeeding = false): Promise<boolean> {
    if (disposed) return false;
    const lifecycle = lifecycleEpoch;
    if (options) {
      const epoch = ++validationEpoch;
      for (const meta of Object.values(engine.state.validationMetaMap)) meta?.lastAbortController.abort();
      const values = snapshotFormValues(engine.store.state.values);
      // The mount pass only seeds validity: it must not count as the reader touching a field.
      if (!isSeeding) for (const path of options.fields ?? Object.keys(values)) overlay.markBlurred(path);
      overlay.setScopeValidating(true);
      const errors = await untilFormAbort(
        validateFormScope(
          values,
          options,
          getOptions().schema,
          messageResolver(),
          getOptions().fallbackErrorMessage ?? 'Validation failed',
        ),
        requestController.signal,
        {},
      );
      if (disposed || epoch !== validationEpoch || lifecycle !== lifecycleEpoch) return false;
      overlay.setScopeValidating(false);
      if (!deepEqual(values, engine.store.state.values)) return false;
      const previous = overlay.getState();
      const retained = Object.fromEntries(
        Object.entries(previous.scopedErrors ?? {}).filter(([path]) => !includesValidationPath(path, options.fields)),
      );
      const fields =
        options.fields &&
        (previous.scopedErrors === null
          ? options.fields
          : previous.scopedFields && [...previous.scopedFields, ...options.fields]);
      overlay.setScope({ ...retained, ...errors }, fields);
      return Object.keys(errors).length === 0 && !unreadable.has(options.fields);
    }
    const epoch = beginFullValidation();
    overlay.touchAll();
    const values = snapshotFormValues(engine.store.state.values);
    const parsing = parseValues(values, true);
    const result = await untilFormAbort(
      Promise.all([engine.validate('submit'), parsing]),
      requestController.signal,
      null,
    );
    return (
      !disposed &&
      lifecycle === lifecycleEpoch &&
      epoch === validationEpoch &&
      result !== null &&
      result[1].ok &&
      !unreadable.has() &&
      deepEqual(values, engine.store.state.values)
    );
  }

  const autoSubmitOnBlur = (): void => {
    if ((getOptions().submitOn ?? SubmitOn.Manual) === SubmitOn.Blur) void queue.submit();
  };

  const setValue = (path: string, value: unknown): void => {
    // Server messages clear on the next change to the field (contract JSDoc).
    overlay.clearServerErrorsAt(path);
    overlay.markChanged(path);
    const isChanged = !deepEqual(getPath(engine.store.state.values, path), value);
    // Triggers TanStack 'change'-cause validation, gated by `revalidateLogic`.
    engine.setFieldValue(path as DeepKeys<TValues>, snapshotFormValues(value) as never);
    identity.replace(path);
    unreadable.restore(path, isChanged);
    // `submitOn: 'change'` — a user-origin write schedules the debounced auto-submit.
    autoSubmit.schedule();
  };

  const getFieldApi = createFieldApis({
    getState: reader.getFieldState,
    setValue,
    blur: (path) => {
      overlay.markBlurred(path);
      // 'blur'-cause validation — runs the schema only in `validateOn: 'blur'` mode.
      void engine.validateField(path as DeepKeys<TValues>, 'blur');
      // `submitOn: 'blur'` — save-on-blur.
      autoSubmitOnBlur();
    },
    isFormDisabled: () => getOptions().isDisabled ?? false,
    unreadable,
  });

  const arrayOperation = (path: string, operation: ArrayOperation): void => {
    // Loose string paths opt out of TanStack's typed array paths with `never`.
    identity.operation(path, operation, () => {
      const field = path as never;
      switch (operation.kind) {
        case ArrayOperationKind.Push:
          engine.pushFieldValue(field, snapshotFormValues(operation.value) as never);
          break;
        case ArrayOperationKind.Insert:
          void engine.insertFieldValue(field, operation.index, snapshotFormValues(operation.value) as never);
          break;
        case ArrayOperationKind.Remove:
          void engine.removeFieldValue(field, operation.index);
          break;
        case ArrayOperationKind.Swap:
          engine.swapFieldValues(field, operation.indexA, operation.indexB);
          break;
        case ArrayOperationKind.Move:
          engine.moveFieldValues(field, operation.fromIndex, operation.toIndex);
          break;
      }
      // Server errors and touched marks follow their rows; client errors are re-validated.
      overlay.markChanged(path);
      overlay.remapForArrayOperation(path, operation);
      unreadable.move(path, operation);
    });
    autoSubmit.schedule();
  };

  function invalidateWork(): void {
    lifecycleEpoch += 1;
    validationEpoch += 1;
    focusEpoch += 1;
    requestController.abort();
    requestController = new AbortController();
    for (const meta of Object.values(engine.state.validationMetaMap)) meta?.lastAbortController.abort();
    engine.baseStore.setState((previous) => ({ ...previous, isFormValidating: false }));
    overlay.setSubmitting(false);
    overlay.setScopeValidating(false);
    autoSubmit.cancel();
  }

  const state = createFormStateView<TValues>(getFormState);

  const form: AppForm<TValues, TanstackFormEngine<TValues>> = {
    field: getFieldApi as AppForm<TValues>['field'],
    state,
    // The same computed `state.values` reads — `form.values` is a shorthand, never a second source.
    get values() {
      return state.values;
    },
    useFormState: createUseFormState<TValues>(getFormState),
    handleSubmit: async (event?: Event) => {
      const epoch = ++focusEpoch;
      return submitWithFocus(queue.submit, () => epoch === focusEpoch, event, getOptions().focusRoot?.());
    },
    validate: (options?: AppFormValidationOptions<TValues>) => validate(options),
    cancelSubmit: () => {
      invalidateWork();
      overlay.applySubmitFailure({ fieldErrors: {}, submitError: AppErrorFactory.cancelled() });
      overlay.setSubmitSuccessful(false);
    },
    invalidateSession: (next) => form.reset(next),
    setValue,
    array: (path) => createArrayApi(path, identity.keys, arrayOperation),
    reset: (next?: TValues) => {
      invalidateWork();
      const values = snapshotFormValues(next ?? overlay.getState().baseline);
      // Kept in step, or a later `update` would restore the stale defaults.
      tanstackOptions.defaultValues = values;
      overlay.reset(snapshotFormValues(values));
      engine.reset(values);
      identity.reset();
      unreadable.restore();
    },
    setFieldErrors: (errors: Record<string, ReadonlyArray<string>>) => overlay.replaceServerErrors(errors),
    clearSubmitError: () => overlay.clearSubmitError(),
    engine,
  };

  return {
    form,
    seedValidity: () => validate({}, true),
    dispose: () => {
      invalidateWork();
      disposed = true;
    },
  };
}

/** The tanstack `useAppForm`; call it in `setup`, with `form.engine` as the native instance. */
export function useAppForm<TValues extends object, TOutput = TValues>(
  options: AppFormOptionsSource<TValues, TOutput>,
): AppForm<TValues, TanstackFormEngine<TValues>> {
  const prelude = createAdapterPrelude<TValues, TOutput>(() => toValue(options));
  const engine = useForm(prelude.tanstackOptions) as TanstackFormEngine<TValues>;
  prelude.bindValues(() => engine.store.state.values);
  const built = buildAppForm<TValues, TOutput>(engine, prelude);

  // Validates on mount when asked without marking touched, seeding `isValid` before TanStack's own pass.
  onMounted(() => {
    if (!toValue(options).validateOnMount) return;
    void built.seedValidity();
    void engine.validate('submit');
  });
  onScopeDispose(built.dispose, true);

  return built.form;
}

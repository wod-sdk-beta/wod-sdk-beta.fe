import type { MaybeRefOrGetter, Ref } from 'vue';

import type { FieldBinding } from '../foundation/primitives/formControlContext';
import type { AppError, Result } from '../foundation/results';
import type { StandardSchemaV1, ValidationMessageCatalogue } from '../foundation/validators';

import type { SubmitErrorMap } from './SubmitErrors';
import type { SubmitOn } from './enums/SubmitOn';
import type { ValidateOn } from './enums/ValidateOn';

/* The engine-free contract every form adapter satisfies; state is read directly off live getters. */

/** Context for the owned submit request. Pass signal to HTTP/mutation transport. */
export interface AppFormSubmitContext {
  readonly signal: AbortSignal;
}

/** A display-only step gate. Final submission always uses the configured whole-form schema. */
export interface AppFormValidationOptions<TValues extends object> {
  /** Selected paths include descendants. Root/cross-field issues always block the gate. */
  readonly fields?: ReadonlyArray<string>;
  /** Optional current-step schema; its output is never used as final submission output. */
  readonly schema?: StandardSchemaV1<TValues, unknown>;
}

/** Defines the options every engine adapter accepts. */
export interface AppFormOptions<TValues extends object, TOutput = TValues> {
  /** Seeds detached editing containers. Async prefill uses `/query`, then `reset(data)`. */
  readonly defaultValues: TValues;
  /** The whole-form validator — any Standard Schema (zod / valibot / arktype). Sync or async. */
  readonly schema?: StandardSchemaV1<TValues, TOutput>;

  // ── validation-config cluster ───────────────────────────────────────────────
  /** When client validation runs; a field shows its client error only once {@link AppFieldApi.errors} does. */
  readonly validateOn?: ValidateOn;
  /** Validates on mount to seed `isValid` without marking fields touched, false by default. */
  readonly validateOnMount?: boolean;
  /** Performs the submit with valid values — usually a `useAppMutation` / `useOptimisticMutation` `mutateAsync`. */
  readonly onSubmit: (values: TOutput, context: AppFormSubmitContext) => Promise<Result<unknown>>;

  // ── submit-config cluster ───────────────────────────────────────────────────
  /** What submits the form, `manual` by default; `change` and `blur` auto-submit user writes only. */
  readonly submitOn?: SubmitOn;
  /** Trailing debounce in ms for `submitOn: 'change'`, coalescing a burst into one submit. Default `0`. */
  readonly submitDebounceMs?: number;
  /** Imperative submission focus root; native submit events supply their form automatically. */
  readonly focusRoot?: () => ParentNode | null | undefined;

  /** Disables every bound field and makes submit inert, false by default. */
  readonly isDisabled?: boolean;
  /** Maps a submit failure to `path → failures`, {@link fieldIssues} by default. */
  readonly mapSubmitError?: (error: unknown) => SubmitErrorMap;
  /** Rewrites a server error path onto a form path; camelCase per segment by default. */
  readonly mapFieldPath?: (serverPath: string) => string;
  /** Safe caller-authored fallback for unexpected submit/validation exceptions. Never includes exception text. */
  readonly fallbackErrorMessage?: string;

  // ── message-catalogue cluster ───────────────────────────────────────────────
  /**
   * Overrides rule-code wording over `defaultValidationMessages`, for client and server failures alike.
   * @remarks Third-party schema messages and unknown codes keep their own text.
   */
  readonly messages?: ValidationMessageCatalogue;
  /** Display labels per field path, prefixed to catalogue messages; `rules[].destination` covers every row. */
  readonly labels?: Readonly<Record<string, string>>;
}

/** The options, as a getter or ref when one must stay live; a plain object is read once. */
export type AppFormOptionsSource<TValues extends object, TOutput = TValues> = MaybeRefOrGetter<
  AppFormOptions<TValues, TOutput>
>;

/** The field API a presentation `Field` hands its slot, with live getters. */
export type AppFieldApi<TValue> = FieldBinding<TValue>;

/** The reactive form state of live getters; bind to the object or use {@link AppForm.useFormState}. */
export interface AppFormState<TValues> {
  /** Read view: write through fields/setValue/array/reset; nested mutation bypasses form notifications. */
  readonly values: TValues;
  readonly isDirty: boolean;
  readonly isValid: boolean;
  readonly isSubmitting: boolean;
  readonly isValidating: boolean;
  /** The submit failure whose mapped paths matched no field — feed the form-level `Alert`. */
  readonly submitError: AppError | null;
  /** The last submit's verdict, `null` before the first one and after `reset`. */
  readonly isSubmitSuccessful: boolean | null;
}

/** A top-level key has its value type; deeper paths are `unknown`. */
export type AppFieldValue<TValues, TPath extends string> = TPath extends keyof TValues ? TValues[TPath] : unknown;

/** A key of `TValues` or any path string, keeping completion for the keys. */
export type AppFieldPath<TValues> = (keyof TValues & string) | (string & {});

/** Array helpers at a path. Invalid indices are ignored; identity follows structural operations. */
export interface AppArrayApi {
  /** Canonical row keys; reset and whole-row/array replacement create fresh identities. */
  readonly keys: ReadonlyArray<string>;
  readonly push: (value: unknown) => void;
  readonly insert: (index: number, value: unknown) => void;
  readonly remove: (index: number) => void;
  readonly swap: (indexA: number, indexB: number) => void;
  readonly move: (fromIndex: number, toIndex: number) => void;
}

/** What `useAppForm` returns — identical across engines; `TEngine` types the escape hatch. */
export interface AppForm<TValues extends object, TEngine = unknown> {
  /** The field at `path`, one object per path across commits. */
  readonly field: <TPath extends AppFieldPath<TValues>>(path: TPath) => AppFieldApi<AppFieldValue<TValues, TPath>>;
  /** The reactive form state; read a member to subscribe to it alone, and never destructure it. */
  readonly state: AppFormState<TValues>;
  /** The shorthand for `form.state.values`, and the same subscription; a read view too. */
  readonly values: TValues;
  /** A state slice as a `Ref`, for a `watch` source or a selection that needs `isEqual`. */
  readonly useFormState: <TSlice>(
    selector: (state: AppFormState<TValues>) => TSlice,
    isEqual?: (a: TSlice, b: TSlice) => boolean,
  ) => Readonly<Ref<TSlice>>;
  /** Validates and runs `onSubmit`, resolving `true` only when both succeed; never rejects. */
  readonly handleSubmit: (event?: Event) => Promise<boolean>;
  /** Validates all values or a step/subset without submitting; touches only selected paths. */
  readonly validate: (options?: AppFormValidationOptions<TValues>) => Promise<boolean>;
  /** Aborts the owned request and pending autosave; retains edits, records a cancelled failure. */
  readonly cancelSubmit: () => void;
  /** Invalidates old-session work and resets to the supplied new-session values or saved baseline. */
  readonly invalidateSession: (next?: TValues) => void;
  /** Writes a value outside a bound field, clearing its server error and validating on change. */
  readonly setValue: <TPath extends AppFieldPath<TValues>>(path: TPath, value: AppFieldValue<TValues, TPath>) => void;
  /** Array helpers at a path — `push` / `insert` / `remove` / `swap` / `move`. */
  readonly array: (path: string) => AppArrayApi;
  /** Restores the current saved baseline, or establishes `next` as the new editing baseline. */
  readonly reset: (next?: TValues) => void;
  /** Applies server field errors outside the submit pipeline, replacing the current server-error overlay. */
  readonly setFieldErrors: (errors: Record<string, ReadonlyArray<string>>) => void;
  /** Clears the form-level `submitError` (a dismissible error banner's reset) — leaves field errors untouched. */
  readonly clearSubmitError: () => void;
  /** The native engine form instance, for the rare need the facade does not cover; it ties the app to one engine. */
  readonly engine: TEngine;
}

/** The module contract every adapter satisfies — enforced by the conformance suite, swapped by import path. */
export interface FormEngine {
  useAppForm<TValues extends object, TOutput = TValues>(
    options: AppFormOptionsSource<TValues, TOutput>,
  ): AppForm<TValues>;
}

// The engine-free forms contract with swappable adapters; an app pins one in `src/form.ts`.

// Facade contract
export type {
  AppFormOptions,
  AppFormSubmitContext,
  AppFormValidationOptions,
  AppFormOptionsSource,
  AppFieldApi,
  AppFormState,
  AppFieldValue,
  AppFieldPath,
  AppArrayApi,
  AppForm,
  FormEngine,
} from './AppForm';

// Server-error path rewrite default — exported so apps can wrap it (`mapFieldPath`)
export { defaultMapFieldPath } from './SubmitErrors';

// Dialog-hosted forms — a fresh session from the record being edited each time the dialog opens.
export { useFormDialogSession, type FormDialogSessionOptions } from './UseFormDialogSession';

// Focuses the first `aria-invalid` control after a failed submit, on any engine.
export { focusFirstInvalid } from './FocusFirstInvalid';

// Typed array rows over the contract, the same on both adapters.
export { useFieldArray } from './UseFieldArray';
export type {
  FieldArray,
  FieldArrayFieldAccessor,
  FieldArrayForm,
  FieldArrayRow,
  FieldArrayVariant,
} from './UseFieldArray';

// Adapter-author seams — building blocks the in-repo adapters share
export { createFieldApi, createFormStateView, createUseFormState, type FieldSlice, type FieldOps } from './FormGlue';
export {
  resolveSubmitFailure,
  toSubmitError,
  type SubmitFailureResolution,
  type SubmitErrorMap,
  type SubmitFieldEntry,
} from './SubmitErrors';
export {
  runStandardSchema,
  createOptionsMessageResolver,
  issuePathToString,
  resultToFieldErrors,
  type MessageOptions,
} from './SchemaValidation';
export { parsePath, formatPath, getPath, setPath, hasPath, type PathKey, type ArrayOperation } from './Paths';

// The value sets of the options and of an array operation
export { ValidateOn } from './enums/ValidateOn';
export { SubmitOn } from './enums/SubmitOn';
export { ArrayOperationKind } from './enums/ArrayOperationKind';

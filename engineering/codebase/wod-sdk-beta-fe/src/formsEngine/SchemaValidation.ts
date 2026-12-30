import { isThenable } from '../foundation/async/IsThenable';
import { AppErrorFactory, type AppError, type Result } from '../foundation/results';
import {
  createMessageResolver,
  ValidationVendor,
  type ResolveValidationMessage,
  type StandardSchemaV1,
  type ValidationMessageCatalogue,
  type ValidatorParseResult,
} from '../foundation/validators';

import { formatPath, type PathKey } from './Paths';

/* Runs a Standard Schema and maps issues by path; a house validator is read natively to keep rule codes. */

/** Normalizes a spec issue path (`PropertyKey | { key }` segments) to the canonical string form. */
export function issuePathToString(path: StandardSchemaV1.Issue['path']): string {
  if (!path || path.length === 0) return '';
  const segments: ReadonlyArray<PathKey> = path.map((segment) => {
    const key = typeof segment === 'object' && segment !== null && 'key' in segment ? segment.key : segment;
    return typeof key === 'number' ? key : String(key);
  });
  return formatPath(segments);
}

/** Folds failure issues into `path → messages`; a success result yields `{}`. */
export function resultToFieldErrors(result: StandardSchemaV1.Result<unknown>): Record<string, ReadonlyArray<string>> {
  if (!result.issues) return {};
  const errors: Record<string, Array<string>> = Object.create(null);
  for (const issue of result.issues) {
    const path = issuePathToString(issue.path);
    (errors[path] ??= []).push(issue.message);
  }
  return errors;
}

/** The native surface a house validator adds to the spec — the un-erased, code-carrying result. */
interface NativeValidator {
  readonly validate: (value: unknown) => ValidatorParseResult<unknown>;
}

/** Detects a house validator by its reported vendor plus the native `validate` it adds to the spec. */
function asNativeValidator(schema: StandardSchemaV1<object, unknown>): NativeValidator | null {
  if (schema['~standard'].vendor !== ValidationVendor) return null;
  const candidate = schema as unknown as Partial<NativeValidator>;
  return typeof candidate.validate === 'function' ? (candidate as NativeValidator) : null;
}

/** Folds a native house result into `path → messages`, rendering each issue through the catalogue. */
function nativeResultToFieldErrors(
  result: ValidatorParseResult<unknown>,
  resolveMessage?: ResolveValidationMessage,
): Record<string, ReadonlyArray<string>> {
  if (result.ok) return {};
  const errors: Record<string, Array<string>> = Object.create(null);
  for (const issue of result.failure.issues) {
    const path = formatPath(issue.path as ReadonlyArray<PathKey>);
    const message = resolveMessage
      ? resolveMessage({ message: issue.message, code: issue.code, params: issue.params }, path)
      : issue.message;
    (errors[path] ??= []).push(message);
  }
  return errors;
}

/** A schema result retaining parsed output alongside display-ready field errors. */
export type FormParseResult<TOutput> = Result<
  TOutput,
  AppError & { readonly fieldErrors: Record<string, ReadonlyArray<string>> }
>;

/** Normalizes failed parsing to the shared result contract. */
export function formParseFailure(fieldErrors: Record<string, ReadonlyArray<string>>): FormParseResult<never> {
  return { ok: false, failure: { ...AppErrorFactory.validation(), fieldErrors } };
}

/** Parses the editing snapshot, synchronously for a sync schema; `resolveMessage` words house validator issues. */
export function parseStandardSchema<TValues extends object, TOutput>(
  schema: StandardSchemaV1<TValues, TOutput>,
  values: TValues,
  resolveMessage?: ResolveValidationMessage,
): FormParseResult<TOutput> | Promise<FormParseResult<TOutput>> {
  const native = asNativeValidator(schema);
  if (native) {
    const result = native.validate(values);
    return result.ok
      ? { ok: true, value: result.value as TOutput }
      : formParseFailure(nativeResultToFieldErrors(result, resolveMessage));
  }
  const convert = (result: StandardSchemaV1.Result<TOutput>): FormParseResult<TOutput> =>
    result.issues ? formParseFailure(resultToFieldErrors(result)) : { ok: true, value: result.value };
  const outcome = schema['~standard'].validate(values);
  return isThenable(outcome) ? Promise.resolve(outcome).then(convert) : convert(outcome);
}

/** Validates a schema for display-only callers that do not consume parsed output. */
export function runStandardSchema<TValues extends object, TOutput = TValues>(
  schema: StandardSchemaV1<TValues, TOutput>,
  values: TValues,
  resolveMessage?: ResolveValidationMessage,
): Record<string, ReadonlyArray<string>> | Promise<Record<string, ReadonlyArray<string>>> {
  const outcome = parseStandardSchema(schema, values, resolveMessage);
  return outcome instanceof Promise
    ? outcome.then((result) => (result.ok ? {} : result.failure.fieldErrors))
    : outcome.ok
      ? {}
      : outcome.failure.fieldErrors;
}

/** The options an adapter reads a message resolver from — the `messages` / `labels` cluster alone. */
export interface MessageOptions {
  /** The catalogue that words the house validator issues. */
  readonly messages?: ValidationMessageCatalogue;

  /** The field names put in a message, by field path. */
  readonly labels?: Readonly<Record<string, string>>;
}

/** Memoizes the message resolver on the `messages` and `labels` options, for both adapters. */
export function createOptionsMessageResolver(getOptions: () => MessageOptions): () => ResolveValidationMessage {
  let resolver: ResolveValidationMessage | null = null;
  let lastMessages: ValidationMessageCatalogue | undefined;
  let lastLabels: Readonly<Record<string, string>> | undefined;

  return () => {
    const { messages, labels } = getOptions();
    if (resolver === null || messages !== lastMessages || labels !== lastLabels) {
      lastMessages = messages;
      lastLabels = labels;
      resolver = createMessageResolver(messages, labels);
    }
    return resolver;
  };
}

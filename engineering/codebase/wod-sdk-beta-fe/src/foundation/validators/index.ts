// validation capability: composable Standard Schema validators with no dependency (Validator.spec.md).

export {
  type PathSegmentKey,
  type ValidationIssue,
  type ValidatorParseResult,
  type ValidationFailure,
  valid,
  invalid,
  describeType,
  formatIssuePath,
} from './ValidationOutcome';

export { type StandardSchemaV1 } from './StandardSchema';

export {
  type ParseFn,
  type Infer,
  type InferInput,
  Validator,
  ValidationVendor,
  toStandardResult,
  toStandardSchema,
} from './Validator';

export {
  StringValidator,
  NumberValidator,
  ExactNumberValidator,
  DateValidator,
  string,
  number,
  exactNumber,
  boolean,
  date,
  literal,
  oneOf,
} from './Primitives';

export {
  type ObjectShape,
  type InferObject,
  type InferTuple,
  ArrayValidator,
  object,
  array,
  record,
  union,
  tuple,
} from './Composites';

export { type PhoneRuleOptions, email, url, uuid, isoDate, phone } from './Formats';

export { type ModelShape, modelSchema, optionalMember } from './ModelSchema';

export { ValidationError, assertValid } from './ValidationError';

export {
  type FieldIssue,
  ValidationCode,
  ValidationCodes,
  ValidationUnit,
  FluentValidationCodes,
  FluentValidationParameters,
} from './RuleCodes';
export {
  type ValidationMessageContext,
  type ValidationMessageEntry,
  type ValidationMessageCatalogue,
  type ResolveValidationMessage,
  defaultValidationMessages,
  createMessageResolver,
} from './Messages';

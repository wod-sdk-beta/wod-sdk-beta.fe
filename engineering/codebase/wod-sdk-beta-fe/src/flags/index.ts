// Dependency-free feature flags whose evaluation never throws, with no peer dependency and no UI.

// Vocabulary — value types, evaluation result, targeting context
export {
  FlagReason,
  FlagErrorCode,
  type JsonPrimitive,
  type JsonValue,
  type JsonObject,
  type FlagValue,
  type FlagScalar,
  type FlagScalarValue,
  type FlagObjectDecoder,
  type ContextAttribute,
  type EvaluationContext,
  type FlagEvaluation,
  type FlagErrorInfo,
} from './FlagTypes';

// Backend seam — what a flag source implements
export type { FlagProvider, FlagResolution } from './FlagProvider';

// Built-in provider — test double + local-dev default, with rule-based targeting
export {
  staticFlagProvider,
  type StaticFlags,
  type StaticFlagEntry,
  type StaticFlagDefinition,
  type StaticFlagRule,
  type StaticFlagCondition,
} from './StaticFlagProvider';

// Evaluator — the app-facing client
export {
  createFlagClient,
  type FlagClient,
  type CreateFlagClientOptions,
  type FlagErrorListener,
  type FlagContextListener,
} from './FlagClient';

// Vue seam — provider component + composables
export { default as FlagsProvider, type FlagsProviderProps } from './providers/FlagsProvider.vue';
export { useFlag, useFlags, useObjectFlag } from './providers/FlagsContext';

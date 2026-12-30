import { isRecord } from '../foundation/results/IsRecord';
import type { FlagProvider, FlagResolution } from './FlagProvider';
import {
  FlagErrorCode,
  FlagReason,
  type ContextAttribute,
  type EvaluationContext,
  type FlagValue,
  type JsonObject,
} from './FlagTypes';

/* The in-memory provider for tests and local development; it casts entries unchecked on purpose. */

/** Defines a targeting condition: an attribute map, where an array means "one of", or a predicate. */
export type StaticFlagCondition =
  | Readonly<Record<string, ContextAttribute | ReadonlyArray<ContextAttribute>>>
  | ((context: EvaluationContext) => boolean);

/** Defines one targeting rule of a static flag — the value served to contexts matching `when`. */
export interface StaticFlagRule<TValue extends FlagValue> {
  /** The condition the evaluation context must satisfy. */
  readonly when: StaticFlagCondition;

  /** The value served on a match — reported with `reason: 'targeting'`. */
  readonly value: TValue;

  /** The variant name reported on a match; falls back to the definition's `variant`. */
  readonly variant?: string;
}

/** Defines a static flag with variants, targeting, or an off switch — the long form of a map entry. */
export interface StaticFlagDefinition<TValue extends FlagValue> {
  /** The value served when no rule matches — reported with `reason: 'static'`. */
  readonly value: TValue;

  /** The variant name reported alongside `value`. */
  readonly variant?: string;

  /** Default `true`; `false` serves every evaluation the caller's default, `reason: 'disabled'`, rules skipped. */
  readonly isEnabled?: boolean;

  /** The targeting rules, evaluated top-down; the first match wins. */
  readonly rules?: ReadonlyArray<StaticFlagRule<TValue>>;
}

/** Defines a flag entry: a bare value or a definition, told apart by a `value` property. */
export type StaticFlagEntry = boolean | string | number | JsonObject | StaticFlagDefinition<FlagValue>;

/** Defines the `key → flag` map backing a {@link staticFlagProvider}. */
export type StaticFlags = Readonly<Record<string, StaticFlagEntry>>;

/** Reports whether one attribute satisfies one expected value — expected array is "one of", actual is "contains". */
function attributeMatches(
  actual: ContextAttribute | undefined,
  expected: ContextAttribute | ReadonlyArray<ContextAttribute>,
): boolean {
  if (Array.isArray(expected)) {
    return (expected as ReadonlyArray<ContextAttribute>).some((candidate) => attributeMatches(actual, candidate));
  }
  if (Array.isArray(actual)) {
    return (actual as ReadonlyArray<string | number | boolean>).some((entry) => entry === expected);
  }
  return actual === expected;
}

/** Reports whether a context satisfies a condition — every attribute matches, or the predicate returns `true`. */
function conditionMatches(condition: StaticFlagCondition, context: EvaluationContext): boolean {
  if (typeof condition === 'function') return condition(context);
  return Object.entries(condition).every(
    ([attribute, expected]) => Object.hasOwn(context, attribute) && attributeMatches(context[attribute], expected),
  );
}

/** Reports whether a map entry is the long form — an object carrying a `value` property. */
function isDefinition(entry: StaticFlagEntry): entry is StaticFlagDefinition<FlagValue> {
  return isRecord(entry) && Object.hasOwn(entry, 'value');
}

/** The keys a definition may carry; the type fails to compile when it misses or invents one. */
const DefinitionKeys: Readonly<Record<keyof StaticFlagDefinition<FlagValue>, true>> = {
  value: true,
  variant: true,
  isEnabled: true,
  rules: true,
};

/** Lists the keys of a definition nothing reads, such as a misspelt off switch in a map parsed from JSON. */
function unknownKeys(definition: StaticFlagDefinition<FlagValue>): ReadonlyArray<string> {
  return Object.keys(definition).filter((key) => !Object.hasOwn(DefinitionKeys, key));
}

/** Creates an in-memory {@link FlagProvider} over a map of key to flag. */
export function staticFlagProvider(flags: StaticFlags = {}): FlagProvider {
  const resolve = (key: string, context: EvaluationContext): FlagResolution<FlagValue> | undefined => {
    const entry = Object.hasOwn(flags, key) ? flags[key] : undefined;
    if (entry === undefined) return undefined; // not configured — the client uses the caller's default

    const definition: StaticFlagDefinition<FlagValue> = isDefinition(entry) ? entry : { value: entry };
    const unknown = unknownKeys(definition);
    if (unknown.length > 0) {
      // Serving the value could turn on a flag its author switched off under a key this provider does not read.
      const errorMessage = `unknown definition key ${unknown.map((name) => `"${name}"`).join(', ')}`;
      return { value: definition.value, errorCode: FlagErrorCode.ProviderError, errorMessage };
    }
    if (definition.isEnabled === false) {
      return { value: definition.value, reason: FlagReason.Disabled, variant: definition.variant };
    }

    for (const rule of definition.rules ?? []) {
      if (conditionMatches(rule.when, context)) {
        return { value: rule.value, reason: FlagReason.Targeting, variant: rule.variant ?? definition.variant };
      }
    }

    return { value: definition.value, reason: FlagReason.Static, variant: definition.variant };
  };

  // Casts without validating, so a mistyped map reaches the client's runtime check.
  return {
    name: 'static',
    resolveBoolean: (key, context) => resolve(key, context) as FlagResolution<boolean> | undefined,
    resolveString: (key, context) => resolve(key, context) as FlagResolution<string> | undefined,
    resolveNumber: (key, context) => resolve(key, context) as FlagResolution<number> | undefined,
    resolveObject: (key, context) => resolve(key, context) as FlagResolution<JsonObject> | undefined,
  };
}

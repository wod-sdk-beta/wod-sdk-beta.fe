import type { Result } from '../foundation/results';

/* OpenFeature-shaped vocabulary without the dependency; a missing flag is `default`, not an error. */

/** Defines a JSON scalar — the leaves of an object flag's payload. */
export type JsonPrimitive = string | number | boolean | null;

/** Defines any JSON-serialisable value inside an object flag's payload. */
export type JsonValue = JsonPrimitive | ReadonlyArray<JsonValue> | JsonObject;

/** Defines an object flag's payload; declare it with `type`, since an `interface` is not assignable. */
export interface JsonObject {
  /** The payload entries — any JSON-serialisable value. */
  readonly [key: string]: JsonValue;
}

/** Defines the scalar flag types. */
export type FlagScalar = boolean | string | number;

/** Defines every value a flag can evaluate to — the four supported flag types. */
export type FlagValue = FlagScalar | JsonObject;

/** Widens fallback literals; a provider can return any value of the selected scalar kind. */
export type FlagScalarValue<T extends FlagScalar> = T extends boolean ? boolean : T extends string ? string : number;

/** Validates an object flag's application shape; return a failure to fall back and report a type mismatch. */
export type FlagObjectDecoder<T extends JsonObject> = (value: unknown) => Result<T, unknown>;

/** Defines an attribute value on an {@link EvaluationContext} — a scalar, or a list for roles and groups. */
export type ContextAttribute = string | number | boolean | null | ReadonlyArray<string | number | boolean>;

/** Defines what a flag is resolved for: the stable `targetingKey` and free-form attributes. */
export interface EvaluationContext {
  /** The stable identity the flag is resolved for — user id, tenant id, device id. */
  readonly targetingKey?: string;

  /** Any further targeting attribute — `plan`, `region`, `roles`, `isInternal`. */
  readonly [attribute: string]: ContextAttribute | undefined;
}

/** Defines why an evaluation produced the value it did. */
export const FlagReason = {
  /** Refers to the flag's configured value, with no rule involved. */
  Static: 'static',
  /** Refers to a value chosen by a targeting rule matching the evaluation context. */
  Targeting: 'targeting',
  /** Refers to `defaultValue` standing in for an unconfigured flag — the pre-rollout state, not a fault. */
  Default: 'default',
  /** Refers to `defaultValue` standing in after a fault, such as a wrong wire type — see `errorCode`. */
  Error: 'error',
  /** Refers to the caller's `defaultValue` standing in because the flag exists but is switched off. */
  Disabled: 'disabled',
} as const;

export type FlagReason = (typeof FlagReason)[keyof typeof FlagReason];

/** Defines what went wrong on an evaluation with `reason: 'error'`. */
export const FlagErrorCode = {
  /** Refers to a resolved value whose runtime type is not the one asked for — a `string` for `getBoolean`. */
  TypeMismatch: 'typeMismatch',
  /** Refers to a provider that threw, rejected, or reported its own failure. */
  ProviderError: 'providerError',
  /** Refers to a `defaultValue` that is not one of the four supported flag types — reachable only from untyped JS. */
  InvalidDefault: 'invalidDefault',
} as const;

export type FlagErrorCode = (typeof FlagErrorCode)[keyof typeof FlagErrorCode];

/** Defines one evaluation's outcome; `value` is always usable and `reason` says where it came from. */
export interface FlagEvaluation<TValue extends FlagValue> {
  /** The flag key evaluated. */
  readonly key: string;

  /** The resolved value, or the caller's `defaultValue` when `reason` is `default` / `error` / `disabled`. */
  readonly value: TValue;

  /** Why this value was produced. */
  readonly reason: FlagReason;

  /** The name of the matched variant, when the provider reports one — for analytics/exposure logging. */
  readonly variant?: string;

  /** What went wrong; set only when `reason` is `error`. */
  readonly errorCode?: FlagErrorCode;

  /** A human-readable description of the fault; set only when `reason` is `error`. */
  readonly errorMessage?: string;
}

/** Defines the fault handed to `createFlagClient({ onError })`; evaluation has already fallen back. */
export interface FlagErrorInfo {
  /** The flag key being evaluated when the fault occurred. */
  readonly key: string;

  /** What went wrong. */
  readonly errorCode: FlagErrorCode;

  /** A human-readable description of the fault. */
  readonly message: string;

  /** The original thrown value, when the fault came from a throwing/rejecting provider. */
  readonly cause?: unknown;
}

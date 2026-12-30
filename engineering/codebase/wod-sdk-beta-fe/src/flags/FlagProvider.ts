import type { EvaluationContext, FlagErrorCode, FlagReason, FlagValue, JsonObject } from './FlagTypes';

/* The adapter a flag source implements; resolution is synchronous from its own snapshot. */

/** Defines what a provider hands back for one flag — the spec's "resolution details". */
export interface FlagResolution<TValue extends FlagValue> {
  /** The resolved value, re-checked by the client. A wrong type falls back to the default, `reason: 'error'`. */
  readonly value: TValue;

  /** Why this value was produced. `static` when omitted, `targeting` on a rule match, `disabled` to gate off. */
  readonly reason?: FlagReason;

  /** The name of the matched variant — surfaced on the evaluation for analytics/exposure logging. */
  readonly variant?: string;

  /** A non-throwing failure channel; the client falls back to the default, `reason: 'error'`, and reports it. */
  readonly errorCode?: FlagErrorCode;

  /** A human-readable description accompanying `errorCode`. */
  readonly errorMessage?: string;
}

/** Defines the flag source of a {@link FlagClient}; `undefined` means unconfigured, and throws are caught. */
export interface FlagProvider {
  /** An optional name for diagnostics / logs (`'static'`, `'launchdarkly'`). */
  readonly name?: string;

  /** Resolves a boolean flag; `undefined` when the flag is not configured. */
  resolveBoolean(key: string, context: EvaluationContext): FlagResolution<boolean> | undefined;

  /** Resolves a string flag; `undefined` when the flag is not configured. */
  resolveString(key: string, context: EvaluationContext): FlagResolution<string> | undefined;

  /** Resolves a number flag; `undefined` when the flag is not configured. */
  resolveNumber(key: string, context: EvaluationContext): FlagResolution<number> | undefined;

  /** Resolves a JSON object flag; `undefined` when the flag is not configured. */
  resolveObject(key: string, context: EvaluationContext): FlagResolution<JsonObject> | undefined;

  /** Runs after the context changes, where a remote adapter refetches; a rejection goes to `onError`. */
  onContextChange?(context: EvaluationContext): void | Promise<void>;
}

import type { AnyConfigField, ConfigField } from './ConfigField';
import { ConfigIssueReason } from './ConfigIssueReason';
import { defaultSources, resolveRaw, type ConfigEnv, type ConfigSource } from './ConfigSource';

/** Defines a schema: each output key with its field. */
export type ConfigSchema = Readonly<Record<string, AnyConfigField>>;

/** Widens an optional field's output to include `undefined`; a required / defaulted field stays `T`. */
type InferField<F> =
  F extends ConfigField<infer T, infer Optional> ? (Optional extends true ? T | undefined : T) : never;

/** Defines the typed object a schema resolves to. */
export type InferConfig<S extends ConfigSchema> = { readonly [K in keyof S]: InferField<S[K]> };

/** Defines where `defineConfig` reads from and how keys are prefixed. */
export interface DefineConfigOptions {
  /** The sources in priority order; `defaultSources(env)` by default. */
  readonly sources?: ReadonlyArray<ConfigSource>;

  /** The app's `import.meta.env`, read after `window.__APP_CONFIG__`; ignored with `sources`. */
  readonly env?: ConfigEnv;

  /** A prefix of every key on lookup: with `'VITE_'`, `API_URL` reads `VITE_API_URL`. */
  readonly prefix?: string;
}

/** Defines one failed key. */
export interface ConfigIssue {
  /** The schema key (output name, without the lookup prefix). */
  readonly key: string;

  /** The full source key looked up (with prefix). */
  readonly lookupKey: string;

  /** Why it failed. */
  readonly reason: ConfigIssueReason;

  /** The description; an `isSecret` field's raw value is never in it. */
  readonly message: string;
}

/** The error `defineConfig` throws, holding every missing and invalid key at once. */
export class ConfigError extends Error {
  /** Every resolution failure across the schema. */
  readonly issues: ReadonlyArray<ConfigIssue>;

  /** Builds the message from every issue. */
  constructor(issues: ReadonlyArray<ConfigIssue>) {
    const lines = issues.map((issue) => `  - ${issue.lookupKey}: ${issue.message}`).join('\n');
    super(`Invalid configuration (${issues.length} ${issues.length === 1 ? 'issue' : 'issues'}):\n${lines}`);
    this.name = 'ConfigError';
    this.issues = Object.freeze(issues.map((issue) => Object.freeze({ ...issue })));
    // Keeps `instanceof` true where `Error` is compiled to ES5.
    Object.setPrototypeOf(this, ConfigError.prototype);
  }
}

/**
 * Resolves a frozen typed object from `schema`; an empty string counts as absent.
 *
 * @param options The sources, or the app's `env`, and the key prefix.
 * @remarks Every missing and invalid key is thrown together as one `ConfigError`.
 */
export function defineConfig<const S extends ConfigSchema>(schema: S, options?: DefineConfigOptions): InferConfig<S> {
  const sources = options?.sources ?? defaultSources(options?.env);
  const prefix = options?.prefix ?? '';

  const resolved: Record<string, unknown> = Object.create(null);
  const issues: Array<ConfigIssue> = [];

  for (const [key, field] of Object.entries(schema) as Array<[string, AnyConfigField]>) {
    const lookupKey = `${prefix}${key}`;
    const raw = resolveRaw(sources, lookupKey);

    if (raw === undefined) {
      if (field.hasDefault) {
        try {
          const value = field.createDefault ? field.createDefault() : field.defaultValue;
          if (value === undefined) throw new TypeError('Config defaults cannot be undefined.');
          resolved[key] = value;
        } catch {
          issues.push({
            key,
            lookupKey,
            reason: ConfigIssueReason.Invalid,
            message: `invalid ${field.typeName} default`,
          });
        }
      } else if (!field.required) {
        resolved[key] = undefined;
      } else {
        issues.push({
          key,
          lookupKey,
          reason: ConfigIssueReason.Missing,
          message: `missing required ${field.typeName}`,
        });
      }
      continue;
    }

    try {
      resolved[key] = field.parse(raw);
    } catch (error) {
      // A field's `parse` throws a string; a secret field's message may quote the value, so it is replaced.
      const detail = typeof error === 'string' ? error : `invalid ${field.typeName}`;
      // Never leak a secret's raw value — the field's own message may quote it, so replace it wholesale.
      const message = field.isSecret ? `invalid ${field.typeName} (value redacted)` : detail;
      issues.push({ key, lookupKey, reason: ConfigIssueReason.Invalid, message });
    }
  }

  if (issues.length > 0) throw new ConfigError(issues);

  return Object.freeze(resolved) as InferConfig<S>;
}

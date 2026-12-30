/** Defines a flat store of raw configuration strings. */
export type ConfigSource = Readonly<Record<string, string | undefined>>;

/** The global a deployment sets its runtime configuration on. */
export const DefaultRuntimeConfigKey = '__APP_CONFIG__';

/** Defines a build-time env record, such as Vite's `import.meta.env`. */
export type ConfigEnv = Readonly<Record<string, unknown>>;

/**
 * Copies the app's env into a frozen source; call it as `importMetaEnvSource(import.meta.env)`.
 *
 * @param env Strings, numbers, booleans and bigints are copied as strings, the rest dropped.
 * @remarks A bundler inlines `import.meta.env` only in the app's own modules, never in this package.
 */
export function importMetaEnvSource(env: ConfigEnv | undefined): ConfigSource {
  const values: Record<string, string> = Object.create(null);
  if (env === null || typeof env !== 'object') return Object.freeze(values);
  for (const key of Object.keys(env)) {
    const value = env[key];
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      typeof value === 'bigint'
    ) {
      values[key] = String(value);
    }
  }
  return Object.freeze(values);
}

/** Reads the runtime global a deployment sets; `{}` without a `window` or an object there. */
export function windowConfigSource(globalKey: string = DefaultRuntimeConfigKey): ConfigSource {
  if (typeof window === 'undefined') return {};
  if (!Object.hasOwn(window, globalKey)) return {};
  const raw = (window as unknown as Record<string, unknown>)[globalKey];
  return raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as ConfigSource) : {};
}

/** Makes a source of a plain record, for tests and values resolved elsewhere. */
export function staticSource(values: Record<string, string | undefined>): ConfigSource {
  return values;
}

/** Returns the default sources: `window.__APP_CONFIG__`, then the app's `env` when given. */
export function defaultSources(env?: ConfigEnv): ReadonlyArray<ConfigSource> {
  return env === undefined ? [windowConfigSource()] : [windowConfigSource(), importMetaEnvSource(env)];
}

/** Returns the first non-empty value of `key`, an earlier source winning. */
export function resolveRaw(sources: ReadonlyArray<ConfigSource>, key: string): string | undefined {
  for (const source of sources) {
    if (!Object.hasOwn(source, key)) continue;
    const hit = (source as Record<string, unknown>)[key];
    if (hit === undefined || hit === null) continue;
    const asString = typeof hit === 'string' ? hit : String(hit);
    if (asString.length === 0) continue;
    return asString;
  }
  return undefined;
}

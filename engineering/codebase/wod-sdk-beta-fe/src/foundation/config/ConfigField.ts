import { LosslessJson } from '../json';
import { ResultExtensions, type Result } from '../results';

/** Defines whether a key may be absent and what stands in for it. */
export interface ConfigFieldOptions<T> {
  /** Makes an absent key an error; on by default without a `default`. */
  readonly required?: boolean;

  /** The value of an absent or empty key. */
  readonly default?: T;

  /** Creates the fallback on each resolution, for a mutable value. */
  readonly defaultFactory?: () => T;

  /** Keeps the raw value out of `ConfigError` messages, for tokens, keys and passwords. */
  readonly isSecret?: boolean;
}

/**
 * Defines one configuration key: its type, its presence rule and how a present string is parsed.
 *
 * @remarks `Optional` widens the output to `T | undefined`: not required and no `default`.
 */
export interface ConfigField<T, Optional extends boolean = false> {
  /** The type name shown in error messages, such as `number`. */
  readonly typeName: string;

  /** Whether a missing key is an error. */
  readonly required: boolean;

  /** Whether a fallback was given. */
  readonly hasDefault: boolean;

  /** The fallback value, read when `hasDefault` is `true`. */
  readonly defaultValue?: T;

  /** Creates the fallback. */
  readonly createDefault?: () => T;

  /** Whether the raw value is redacted from error output. */
  readonly isSecret: boolean;

  /** A type marker of optionality, never set or read. */
  readonly __optional?: Optional;

  /** Parses a present, non-empty string; throws a `string` that describes the failure. */
  parse(raw: string): T;
}

/** Optional when the options give no fallback and set `required: false`. */
type Optionality<O> = O extends { default: unknown } | { defaultFactory: unknown }
  ? false
  : O extends { required: false }
    ? true
    : false;

/** Defines a field of any type, which every `ConfigField` is assignable to. */
export type AnyConfigField = ConfigField<unknown, boolean>;

/** Creates a field from its parser and its options. */
function createField<T>(
  typeName: string,
  parse: (raw: string) => T,
  options: ConfigFieldOptions<T> | undefined,
): ConfigField<T, boolean> {
  const hasValue = options !== undefined && Object.hasOwn(options, 'default');
  const hasFactory = options !== undefined && Object.hasOwn(options, 'defaultFactory');
  if (hasValue && hasFactory) throw new TypeError('Choose default or defaultFactory, not both.');
  if (
    hasValue &&
    (options.default === undefined ||
      (typeof options.default === 'object' && options.default !== null) ||
      typeof options.default === 'function')
  ) {
    throw new TypeError('Use defaultFactory for mutable config defaults; undefined is not a default.');
  }
  if (hasFactory && typeof options.defaultFactory !== 'function')
    throw new TypeError('defaultFactory must be a function.');
  const hasDefault = hasValue || hasFactory;
  return Object.freeze({
    typeName,
    parse,
    hasDefault,
    defaultValue: hasValue ? options.default : undefined,
    createDefault: hasFactory ? options.defaultFactory : undefined,
    // A field is required unless it has a default or opts out.
    required: hasDefault ? false : (options?.required ?? true),
    isSecret: options?.isSecret ?? false,
  });
}

/** Creates a string field; the value is kept as it is. */
export function str<const O extends ConfigFieldOptions<string> = ConfigFieldOptions<string>>(
  options?: O,
): ConfigField<string, Optionality<O>> {
  return createField('string', (raw) => raw, options) as ConfigField<string, Optionality<O>>;
}

/** Creates a finite number field. */
export function num<const O extends ConfigFieldOptions<number> = ConfigFieldOptions<number>>(
  options?: O,
): ConfigField<number, Optionality<O>> {
  return createField(
    'number',
    (raw) => {
      const value = raw.trim() === '' ? Number.NaN : Number(raw);
      if (!Number.isFinite(value)) throw `expected a number, got "${raw}"`;
      return value;
    },
    options,
  ) as ConfigField<number, Optionality<O>>;
}

/** The spellings read as `true`, in any case. */
const TrueTokens = new Set(['true', '1', 'yes', 'on']);

/** The spellings read as `false`, in any case. */
const FalseTokens = new Set(['false', '0', 'no', 'off']);

/** Creates a boolean field: `true/1/yes/on` or `false/0/no/off`. */
export function bool<const O extends ConfigFieldOptions<boolean> = ConfigFieldOptions<boolean>>(
  options?: O,
): ConfigField<boolean, Optionality<O>> {
  return createField(
    'boolean',
    (raw) => {
      const token = raw.trim().toLowerCase();
      if (TrueTokens.has(token)) return true;
      if (FalseTokens.has(token)) return false;
      throw `expected a boolean (true/false/1/0/yes/no/on/off), got "${raw}"`;
    },
    options,
  ) as ConfigField<boolean, Optionality<O>>;
}

/** Creates a field that takes one of `values`, typed as their union. */
export function oneOf<
  const V extends ReadonlyArray<string>,
  const O extends ConfigFieldOptions<V[number]> = ConfigFieldOptions<V[number]>,
>(values: V, options?: O): ConfigField<V[number], Optionality<O>> {
  return createField(
    `one of [${values.join(', ')}]`,
    (raw) => {
      if ((values as ReadonlyArray<string>).includes(raw)) return raw as V[number];
      throw `expected one of [${values.join(', ')}], got "${raw}"`;
    },
    options,
  ) as ConfigField<V[number], Optionality<O>>;
}

/** Creates a URL field; the string is kept as it is once `URL` accepts it. */
export function url<const O extends ConfigFieldOptions<string> = ConfigFieldOptions<string>>(
  options?: O,
): ConfigField<string, Optionality<O>> {
  return createField(
    'url',
    (raw) => {
      try {
        // `URL` throws on a malformed value; the caller's own string is returned.
        void new URL(raw);
        return raw;
      } catch {
        throw `expected a valid URL, got "${raw}"`;
      }
    },
    options,
  ) as ConfigField<string, Optionality<O>>;
}

/** Creates a TCP port field: an integer from 1 to 65535. */
export function port<const O extends ConfigFieldOptions<number> = ConfigFieldOptions<number>>(
  options?: O,
): ConfigField<number, Optionality<O>> {
  return createField(
    'port',
    (raw) => {
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 1 || value > 65535) throw `expected a port in 1..65535, got "${raw}"`;
      return value;
    },
    options,
  ) as ConfigField<number, Optionality<O>>;
}

/** Defines the decoder of a parsed JSON value; its failure carries the decoder's own data. */
export type ConfigJsonDecoder<T> = (value: unknown) => Result<T, unknown>;

/** Creates a JSON field of unknown shape; numbers stay `ExactNumber` values. */
export function json<const O extends ConfigFieldOptions<unknown> = ConfigFieldOptions<unknown>>(
  options?: O,
): ConfigField<unknown, Optionality<O>>;
/** Creates a JSON field decoded into its shape; a decoder failure rejects it. */
export function json<T, const O extends ConfigFieldOptions<T> = ConfigFieldOptions<T>>(
  decode: ConfigJsonDecoder<T>,
  options?: O,
): ConfigField<T, Optionality<O>>;
export function json(
  decodeOrOptions?: ConfigJsonDecoder<unknown> | ConfigFieldOptions<unknown>,
  options?: ConfigFieldOptions<unknown>,
): ConfigField<unknown, boolean> {
  const decode =
    typeof decodeOrOptions === 'function' ? decodeOrOptions : (value: unknown) => ResultExtensions.ok(value);
  return createField(
    'json',
    (raw) => {
      const parsed = LosslessJson.parse(raw);
      if (!parsed.ok) throw 'expected valid JSON';
      const decoded = decode(parsed.value);
      if (!decoded.ok) throw 'JSON value failed its decoder';
      return decoded.value;
    },
    typeof decodeOrOptions === 'function' ? options : decodeOrOptions,
  );
}

/** Defines how a `list` field splits its value. */
export interface ListFieldOptions extends ConfigFieldOptions<ReadonlyArray<string>> {
  /** The item separator, a comma by default. */
  readonly separator?: string;
}

/** Creates a string list field: split, trimmed, empty items dropped. */
export function list<const O extends ListFieldOptions = ListFieldOptions>(
  options?: O,
): ConfigField<ReadonlyArray<string>, Optionality<O>> {
  const separator = options?.separator ?? ',';
  return createField<ReadonlyArray<string>>(
    'list',
    (raw) =>
      raw
        .split(separator)
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    options,
  ) as ConfigField<ReadonlyArray<string>, Optionality<O>>;
}

import {
  computed,
  inject,
  provide,
  toValue,
  unref,
  type ComputedRef,
  type InjectionKey,
  type MaybeRef,
  type MaybeRefOrGetter,
} from 'vue';

/** Defines the values of a message template, `{name}` taking `name`. */
export type MessageVars = Record<string, string | number>;

/** Defines the messages: a template per key, or a resolver of its own such as an ICU one. */
export type Messages = Record<string, string> | ((key: string, vars?: MessageVars) => string);

/** Fills `{token}` placeholders from `vars`; an unknown token stays. */
export function interpolate(template: string, vars?: MessageVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) =>
    Object.hasOwn(vars, token) ? String(vars[token]) : match,
  );
}

/** Resolves a message: the app's override, else the SDK's `fallback`, else the key. */
export function resolveMessage(
  messages: Messages | undefined,
  key: string,
  vars?: MessageVars,
  fallback?: string,
): string {
  if (typeof messages === 'function') return messages(key, vars);
  const template = messages && Object.hasOwn(messages, key) ? messages[key] : undefined;
  return interpolate(template ?? fallback ?? key, vars);
}

/** Defines what `useLocale` returns. */
export interface LocaleContextValue {
  /** The active BCP 47 locale, such as `de`. */
  readonly locale: ComputedRef<string>;
  /** Resolves a message key, reading the messages at call time, so a `computed` tracks a swap. */
  readonly t: (key: string, vars?: MessageVars, fallback?: string) => string;
}

/** The locale without a provider, the same on the server and the first client render. */
const DefaultLocale = 'en-US';

/** Identifies the locale owned by the nearest provider. */
export const LocaleKey: InjectionKey<LocaleContextValue> = Symbol('wod.locale');

/**
 * Provides a locale and its messages; `LocaleProvider` and any component that owns a locale call it.
 *
 * @param locale The locale; `en-US` when omitted.
 * @param messages The overrides; wrap a changing source in a ref or computed.
 */
export function provideLocale(
  locale?: MaybeRefOrGetter<string | undefined>,
  messages?: MaybeRef<Messages | undefined>,
): LocaleContextValue {
  const value: LocaleContextValue = {
    locale: computed(() => toValue(locale) ?? DefaultLocale),
    t: (key, vars, fallback) => resolveMessage(unref(messages), key, vars, fallback),
  };
  provide(LocaleKey, value);
  return value;
}

/** Reads the active locale and `t`; without a provider, `en-US` and the fallback texts. */
export function useLocale(): LocaleContextValue {
  return inject(
    LocaleKey,
    () => ({
      locale: computed(() => DefaultLocale),
      t: (key: string, vars?: MessageVars, fallback?: string) => interpolate(fallback ?? key, vars),
    }),
    true,
  );
}

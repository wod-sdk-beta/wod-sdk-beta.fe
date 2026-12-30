import { PluralForm } from './enums/PluralForm';
import { pluralCategoryOf } from './IntlFormatters';
import type { LocaleContextValue, MessageVars } from './providers/LocaleContext';

/** Defines the two messages of a counted thing, each as its key and its English text. */
export interface CountedMessages {
  readonly one: readonly [key: string, text: string];
  readonly many: readonly [key: string, text: string];
}

/** @internal The message of a key, `''` without one: a table gives the fallback back, a resolver function the key. */
function ownMessage(locale: LocaleContextValue, key: string, vars: MessageVars | undefined): string {
  const text = locale.t(key, vars, '');
  return text === key ? '' : text;
}

/**
 * Resolves a counted message in the form its number takes in the locale.
 *
 * @remarks A few takes the key of many with `Few`; where that or the key of one has no message, many serves.
 */
export function translateCount(
  locale: LocaleContextValue,
  count: number,
  vars: MessageVars | undefined,
  { one, many }: CountedMessages,
): string {
  const [oneKey, oneText] = one;
  const [manyKey, manyText] = many;
  const form = pluralCategoryOf(count, locale.locale.value);

  // A form without a message of its own takes that of many, so a table with that one alone keeps speaking.
  if (form === PluralForm.One) return ownMessage(locale, oneKey, vars) || locale.t(manyKey, vars, oneText);
  const few = form === PluralForm.Few ? ownMessage(locale, `${manyKey}Few`, vars) : '';
  return few || locale.t(manyKey, vars, manyText);
}

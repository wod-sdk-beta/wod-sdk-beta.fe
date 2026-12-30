import { PluralForm } from './enums/PluralForm';
import { primaryLanguageOf, UiLanguage, UiLanguageNames } from './enums/UiLanguage';
import { formatNumber } from './NumberFormatters';

/** The form of a Russian noun after a number. @internal */
function russianForm(count: number): PluralForm {
  if (!Number.isInteger(count)) return PluralForm.Other;
  const tens = Math.abs(count) % 100;
  const units = tens % 10;
  if (tens >= 11 && tens <= 14) return PluralForm.Many;
  if (units === 1) return PluralForm.One;
  return units >= 2 && units <= 4 ? PluralForm.Few : PluralForm.Many;
}

/** The plural form of a count; English and Russian have forms, every other language here reads as having one. */
export function pluralFormOf(count: number, locale: string): PluralForm {
  const language = primaryLanguageOf(locale);
  if (language === UiLanguage.Russian) return russianForm(count);
  // `Intl.PluralRules('uz')` tells one from many, but an Uzbek noun after a number never changes.
  return language === UiLanguage.English && Math.abs(count) === 1 ? PluralForm.One : PluralForm.Other;
}

/** The Russian noun after a count: `день`, `дня`, `дней`; a fraction takes the form of a few, `1,5 дня`. */
export function russianNoun(count: number, one: string, few: string, many: string): string {
  const form = russianForm(count);
  if (form === PluralForm.One) return one;
  return form === PluralForm.Many ? many : few;
}

/** Counts a noun in English: `1 source`, `3 sources`; an irregular plural is given. */
export function countEnglish(count: number, one: string, other = `${one}s`): string {
  const form = pluralFormOf(count, UiLanguageNames[UiLanguage.English].tag);
  return `${count} ${form === PluralForm.One ? one : other}`;
}

/** Counts a noun in Russian: `21 день`, `3 дня`, `5 дней`; the number never parts from its noun. */
export function countRussian(count: number, one: string, few: string, many: string): string {
  const number = formatNumber(count, UiLanguageNames[UiLanguage.Russian].tag);
  return `${number}\u00a0${russianNoun(count, one, few, many)}`;
}

/** Counts things in Uzbek, whose noun stays as it is: `5 ta manba`; a unit of measure takes no `ta`. */
export function countUzbek(count: number, noun: string): string {
  return `${formatNumber(count, UiLanguageNames[UiLanguage.Uzbek].tag)}\u00a0ta ${noun}`;
}

/** Names a thing by its place in Uzbek, `2-sahifa`, `2026-yil`, whose hyphen never ends a line. */
export function uzbekOrdinal(place: number | string, noun: string): string {
  return `${place}\u2011${noun}`;
}

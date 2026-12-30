# Languages

Texts by language for a product in English, Russian and Uzbek, beside the locale provider and the `Intl` formatters.

Public import: `@wod-sdk-beta/fe/foundation/i18n`.

## The set

- `UiLanguage` is `en`, `ru`, `uz`. `UiLanguageNames` gives each its own `name`, the `short` letters a tight picker
  shows and the `tag` its dates and numbers are written by. `isUiLanguage` and `primaryLanguageOf` read a tag.

## Texts

- `createLanguageTexts({ en: EnglishTexts, ru: () => import(…), uz: () => import(…) })` holds texts by language. One
  given as an object is there from the start; one given as a function loads when asked for, once. A failed `import()`
  stays failed until the page reloads (Chromium and WebKit), so the message for it asks for a reload.
- The English module is the shape: `typeof EnglishTexts` types the others, so a missing text does not compile.
- `createLoadedLanguage(initial, texts)` is the language on the screen. `show(language)` changes it once every text it
  needs has loaded, in the same tick when they are here. It answers `false` when they did not load, and the shown one
  stays; of two choices the later wins, whichever loads first.

## The reader's language

- `createLanguagePreference` keeps the choice in storage: the kept one, else the first of the browser's languages the
  app has, else the fallback. Nothing is stored before a choice, and other tabs follow one.
- `bindLanguageChoice(choice, loaded, onFailed)` shows a remembered choice, such as that preference, through
  `loaded`, and returns a writable ref of the shown language. It shows the choice at once and on every change.
- A choice assigned to that ref whose texts do not load is given back to `choice`. One made elsewhere stays, since
  that tab may have its texts, and assigning it here tries again. `onFailed` runs in both cases.
- `useDocumentLanguage(tag)` keeps `<html lang>` right and gives the old value back with its scope; only an app's root
  calls it. On a server it does nothing.

## Plurals, numbers and dates

- Chrome ships no number, date or list data for Latin Uzbek: `Intl` writes `1,234.5`, `M11` and `a and b`. Where the
  runtime lacks them the SDK writes its own, and `pluralFormOf` has the plural rules itself.
- Every number the SDK writes takes Uzbek's separators, a counted one in a component too: `1 234,5`, `12%`, and money
  with the currency after the sum. `ru-RU` lends the separators and the currency's place, `uk-UA` the percentage.
- A format that writes words is never lent (`notation: 'compact'`, `style: 'unit'`, `currencyDisplay: 'name'`): the
  root locale's words read better in Uzbek text than Russian ones.
- A date keeps the runtime's order with the SDK's month and weekday words, `dateStyle` included: `2026 noyabr 3`.
- A conjunction list reads `a, b va v`, and `a, b, v` when narrow or in Cyrillic; other list types stay `Intl`'s.
- Numbers, sums and percentages lose the minus sign when they round to zero: `-0.001` of a dollar is `$0.00`.
- `countEnglish`, `countRussian` and `countUzbek` write a count with its noun. A Russian fraction takes the form of a
  few.
- `uzbekOrdinal` names a thing by its place, `2-sahifa`, `2026-yil`, with a hyphen that never ends a line (`U+2011`).
- `formatMoney` puts the currency after the sum in Russian and Uzbek (`1 250 000 so'm`), before it in English
  (`$1,250`); whole sums unless more fraction digits are asked for.
- `formatClock`, `formatWhen`, `formatDate`, `formatDateTime`, `formatCalendarDay` and `formatDateRange` write
  `9 Nov 2026`, `9 ноября 2026`, `2026-yil 9-noyabr`; ranges and times follow the same order. Each takes the zone, the
  locale, the words and "now" it needs, and yields `undefined` for a value it cannot read.

## Words of the SDK components

- `RussianSdkMessages` and `UzbekSdkMessages` hold the SDK's own keys, for `provideLocale(tag, messages)`; the SDK
  itself speaks English. A product spreads its own wording over them: `{ ...RussianSdkMessages, 'Tag.closeLabel': … }`.
- Each table is an entry of its own, `foundation/i18n/messages/ru` and `foundation/i18n/messages/uz`, and the
  `foundation/i18n` entry holds neither. So a language loads alone, once a reader asks for it:

  ```ts
  const sdkWords = createLanguageTexts<UiLanguage, Record<string, string>>({
    en: {},
    ru: () => import('@wod-sdk-beta/fe/foundation/i18n/messages/ru').then((entry) => entry.RussianSdkMessages),
    uz: () => import('@wod-sdk-beta/fe/foundation/i18n/messages/uz').then((entry) => entry.UzbekSdkMessages),
  });
  const { language, show } = createLoadedLanguage<UiLanguage>(UiLanguage.English, [sdkWords]);
  provideLocale(language, computed(() => sdkWords.of(language.value)));
  ```

- Both tables are complete: they hold every key a component asks for. A key starts with the name of the component or
  module that asks; `AddressRegion.{code}` and `AddressPostalCode.{code}` are the words of `AddressEditor` per country.
- A counted message has a key of one, a key of many and `{many}Few`: `1 ответ`, `3 ответа`, `5 ответов`. The
  components read the three through `translateCount` (`TranslateCount.ts`, not exported), by the locale's
  `Intl.PluralRules`. Uzbek writes all three alike, its noun staying as it is.
- A form without a message takes that of many, so a table with the message of many alone uses it for every count. A
  `messages` function is asked for all three.
- `tests/unit/foundation/i18n/SdkMessages.test.ts` fails on a missing key, on a dead one, on `{values}` that differ
  from the English text and on a key named after no file of the source.

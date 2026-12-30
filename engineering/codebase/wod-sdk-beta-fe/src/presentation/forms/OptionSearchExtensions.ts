import type { PickerOption } from './PickerOption';

/** Extends an option list's search with one way to compare text. */
export const OptionSearchExtensions = {
  /** @internal The combining marks and the apostrophe lookalikes a reader leaves out or types for one another. */
  FoldedMarksRegex: /[\p{M}'`´ʹʻʼʽˈ‘’′]/gu,

  /** Returns the options whose text holds the query, in their order; every one for an empty query. */
  filter<TOption extends PickerOption>(
    options: ReadonlyArray<TOption>,
    query: string,
    locale: string,
  ): ReadonlyArray<TOption> {
    if (query.trim() === '') return options;
    return options.filter((option) =>
      OptionSearchExtensions.matches(OptionSearchExtensions.textOf(option), query, locale),
    );
  },

  /** Returns the text an option is found by. */
  textOf(option: Pick<PickerOption, 'label' | 'searchText'>): string {
    return option.searchText ?? String(option.label);
  },

  /** Reports whether a text holds the query, whatever the case, accents or apostrophes; an empty one is held. */
  matches(text: string, query: string, locale: string): boolean {
    const wanted = OptionSearchExtensions.fold(query.trim(), locale);
    return wanted === '' || OptionSearchExtensions.fold(text, locale).includes(wanted);
  },

  /** @internal Writes a text as the search compares it: lower case in the locale, without marks or apostrophes. */
  fold(text: string, locale: string): string {
    return text.toLocaleLowerCase(locale).normalize('NFD').replace(OptionSearchExtensions.FoldedMarksRegex, '');
  },
} as const;

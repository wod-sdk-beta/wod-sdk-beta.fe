import { effectScope, shallowRef } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import {
  bindLanguageChoice,
  countEnglish,
  countRussian,
  countUzbek,
  createLanguageTexts,
  createLoadedLanguage,
  formatMoney,
  formatNumber,
  isUiLanguage,
  matchLanguage,
  PluralForm,
  pluralFormOf,
  russianNoun,
  UiLanguage,
  UiLanguageNames,
  useDocumentLanguage,
  uzbekOrdinal,
} from '@src/foundation/i18n';

const languages = Object.values(UiLanguage);
/** The spaces a formatter picks, read as plain ones. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the set of languages', () => {
  it('knows its own languages alone and names each by its own words', () => {
    expect(['en', 'ru', 'uz', 'de', 'toString', 1].filter(isUiLanguage)).toEqual(['en', 'ru', 'uz']);
    expect(languages.map((language) => UiLanguageNames[language].short)).toEqual(['EN', 'RU', 'UZ']);
  });

  it('takes the first wanted language the app has, by its primary subtag', () => {
    expect(matchLanguage(['de-DE', 'uz-Cyrl-UZ', 'ru'], languages, 'en')).toBe('uz');
    expect(matchLanguage(['de'], languages, 'en')).toBe('en');
    expect(matchLanguage([], languages, 'en')).toBe('en');
  });

  it('leaves the page alone where there is none', () => {
    expect(typeof document).toBe('undefined');
    const scope = effectScope();
    expect(() => scope.run(() => useDocumentLanguage('ru'))).not.toThrow();
    scope.stop();
  });
});

describe('createLanguageTexts', () => {
  it('holds bundled texts from the start and loads another language once', async () => {
    const loadRussian = vi.fn(async () => ({ hello: 'Привет' }));
    const texts = createLanguageTexts<UiLanguage, { hello: string }>({
      en: { hello: 'Hello' },
      ru: loadRussian,
      uz: async () => ({ hello: 'Salom' }),
    });
    expect(texts.of('en').hello).toBe('Hello');
    expect(texts.isLoaded('ru')).toBe(false);
    expect(() => texts.of('ru')).toThrow('not loaded');
    await texts.load('ru');
    await texts.load('ru');
    expect(texts.of('ru').hello).toBe('Привет');
    expect(loadRussian).toHaveBeenCalledOnce();
  });
});

describe('createLoadedLanguage', () => {
  const loading = (load: (language: UiLanguage) => Promise<void>) => {
    const loaded = new Set<UiLanguage>(['en']);
    return createLoadedLanguage<UiLanguage>('en', [
      {
        isLoaded: (language) => loaded.has(language),
        load: async (language) => {
          await load(language);
          loaded.add(language);
        },
      },
    ]);
  };

  it('keeps the shown language until the texts of the next are here', async () => {
    let arrive = () => {};
    const { language, show } = loading(() => new Promise((resolve) => (arrive = resolve)));
    const shown = show('ru');
    expect(language.value).toBe('en');
    arrive();
    await expect(shown).resolves.toBe(true);
    expect(language.value).toBe('ru');
  });

  it('shows loaded texts in the same tick', () => {
    const { language, show } = createLoadedLanguage<UiLanguage>('en', [{ isLoaded: () => true, load: vi.fn() }]);
    void show('uz');
    expect(language.value).toBe('uz');
  });

  it('keeps the shown language and says so when the texts do not load', async () => {
    const { language, show } = loading(() => Promise.reject(new Error('offline')));
    await expect(show('ru')).resolves.toBe(false);
    expect(language.value).toBe('en');
  });

  it('shows the last choice when an earlier one loads after it', async () => {
    const arrivals = new Map<UiLanguage, () => void>();
    const { language, show } = loading((next) => new Promise((resolve) => arrivals.set(next, resolve)));
    const [first, second] = [show('ru'), show('uz')];
    arrivals.get('uz')!();
    await second;
    arrivals.get('ru')!();
    await first;
    expect(language.value).toBe('uz');
  });
});

describe('bindLanguageChoice', () => {
  /** A bound choice over texts whose languages answer only when the test says so; Russian is here from the start. */
  function bound(initial: UiLanguage = UiLanguage.Russian) {
    const answers = new Map<UiLanguage, (isLoaded: boolean) => void>();
    const held = (language: UiLanguage) => () =>
      new Promise<{ words: string }>((resolve, reject) => {
        answers.set(language, (isLoaded) => (isLoaded ? resolve({ words: language }) : reject(new Error('offline'))));
      });
    const texts = createLanguageTexts<UiLanguage, { words: string }>({
      ru: { words: 'ru' },
      uz: held('uz'),
      en: held('en'),
    });
    // The remembered choice, which another tab changes too.
    const choice = shallowRef<UiLanguage>(initial);
    const onFailed = vi.fn();
    const loaded = createLoadedLanguage<UiLanguage>(UiLanguage.Russian, [texts]);
    const scope = effectScope();
    const language = scope.run(() => bindLanguageChoice(choice, loaded, onFailed))!;
    const answer = (next: UiLanguage, isLoaded = true) => answers.get(next)?.(isLoaded);
    return { choice, language, onFailed, answer, scope };
  }

  it('shows the remembered choice once its texts are here', async () => {
    const { language, answer } = bound(UiLanguage.Uzbek);
    expect(language.value).toBe('ru');
    answer('uz');
    await vi.waitFor(() => expect(language.value).toBe('uz'));
  });

  it('records a choice at once and shows it only once its texts are here', async () => {
    const { choice, language, answer } = bound();
    language.value = 'uz';
    expect(choice.value).toBe('uz');
    expect(language.value).toBe('ru');
    answer('uz');
    await vi.waitFor(() => expect(language.value).toBe('uz'));
  });

  it('is the last of two quick choices, whichever loads first', async () => {
    const { language, answer } = bound();
    language.value = 'uz';
    language.value = 'en';
    answer('en');
    await vi.waitFor(() => expect(language.value).toBe('en'));
    answer('uz');
    await settle();
    expect(language.value).toBe('en');
  });

  it('gives a choice made here back when its texts do not load', async () => {
    const { choice, language, onFailed, answer } = bound();
    language.value = 'uz';
    answer('uz', false);
    await vi.waitFor(() => expect(onFailed).toHaveBeenCalledOnce());
    expect([choice.value, language.value]).toEqual(['ru', 'ru']);
  });

  it('leaves the choice of another tab as it is, and takes it once the reader makes it here', async () => {
    const { choice, language, onFailed, answer } = bound();
    choice.value = 'uz';
    answer('uz', false);
    await vi.waitFor(() => expect(onFailed).toHaveBeenCalledOnce());
    expect([choice.value, language.value]).toEqual(['uz', 'ru']);

    language.value = 'uz';
    answer('uz');
    await vi.waitFor(() => expect(language.value).toBe('uz'));
  });

  it('gives nothing back for another tab after a failed choice of its own', async () => {
    const { choice, language, onFailed, answer } = bound();
    language.value = 'uz';
    answer('uz', false);
    await vi.waitFor(() => expect(choice.value).toBe('ru'));
    choice.value = 'uz';
    answer('uz', false);
    await vi.waitFor(() => expect(onFailed).toHaveBeenCalledTimes(2));
    expect(choice.value).toBe('uz');
  });

  it('stops following the choice with its scope', async () => {
    const { choice, language, answer, scope } = bound();
    scope.stop();
    choice.value = 'uz';
    answer('uz');
    await settle();
    expect(language.value).toBe('ru');
  });
});

describe('plural forms', () => {
  it('follows the rules of each language, whatever the browser speaks', () => {
    const forms = (locale: string) =>
      [0, 1, 2, 5, 11, 14, 21, 22, 111, 1.5].map((count) => pluralFormOf(count, locale));
    expect(forms('ru-RU').join(' ')).toBe('many one few many many many one few many other');
    expect(new Set(forms('uz'))).toEqual(new Set([PluralForm.Other]));
    expect(forms('en-GB').filter((form) => form === PluralForm.One)).toHaveLength(1);
  });

  it('counts with the noun beside its number', () => {
    const days = [1, 2, 5, 21, 1.5, 1250].map((count) => plain(countRussian(count, 'день', 'дня', 'дней')));
    expect(days).toEqual(['1 день', '2 дня', '5 дней', '21 день', '1,5 дня', '1 250 дней']);
    expect(russianNoun(3, 'день', 'дня', 'дней')).toBe('дня');
    expect(countUzbek(5, 'manba')).toBe('5\u00a0ta manba');
    expect(uzbekOrdinal(2, 'sahifa')).toBe('2\u2011sahifa');
    expect([countEnglish(1, 'day'), countEnglish(0, 'day'), countEnglish(2, 'city', 'cities')]).toEqual([
      '1 day',
      '0 days',
      '2 cities',
    ]);
  });
});

describe('numbers and money', () => {
  it('writes the separators of each language', () => {
    expect(formatNumber(12500.5, 'en-GB')).toBe('12,500.5');
    expect(plain(formatNumber(12500.5, 'ru-RU'))).toBe('12 500,5');
    expect(plain(formatNumber(12500.5, 'uz-Latn-UZ'))).toBe('12 500,5');
  });

  it('puts the currency where each language does, by the name its readers know', () => {
    expect(formatMoney(1250, 'USD', 'en-GB')).toBe('$1,250');
    expect(plain(formatMoney(1250000, 'UZS', 'ru-RU'))).toBe('1 250 000 сум');
    expect(plain(formatMoney(1250000, 'UZS', 'uz-Latn-UZ'))).toBe("1 250 000 so'm");
    expect(plain(formatMoney(12.5, 'USD', 'uz', 2))).toBe('12,5 $');
    expect(plain(formatMoney(5, 'KZT', 'uz'))).toBe('5 KZT');
  });
});

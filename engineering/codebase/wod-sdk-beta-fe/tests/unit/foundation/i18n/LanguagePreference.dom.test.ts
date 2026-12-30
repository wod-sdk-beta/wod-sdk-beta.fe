import { effectScope, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLanguagePreference, UiLanguage, useDocumentLanguage } from '@src/foundation/i18n';

const languages = Object.values(UiLanguage);
let pageLanguage = '';

beforeEach(() => {
  pageLanguage = document.documentElement.lang;
  localStorage.clear();
});
afterEach(() => {
  document.documentElement.lang = pageLanguage;
});

describe('createLanguagePreference', () => {
  it('keeps a choice, ignores a stored value it does not know and follows another tab', async () => {
    const options = { storageKey: 'app.language', languages, fallback: UiLanguage.English, wanted: ['ru-RU'] };
    const scope = effectScope();
    const language = scope.run(() => createLanguagePreference(options))!;
    const again = () => scope.run(() => createLanguagePreference(options))!.value;
    expect(language.value).toBe('ru');
    expect(localStorage.length).toBe(0);
    language.value = 'uz';
    expect(again()).toBe('uz');
    const stored = localStorage.getItem('app.language')!.replace('uz', 'en');
    localStorage.setItem('app.language', stored);
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'app.language', newValue: stored, storageArea: localStorage }),
    );
    await nextTick();
    expect(language.value).toBe('en');
    localStorage.setItem('app.language', stored.replace('en', 'de'));
    expect(again()).toBe('ru');
    scope.stop();
  });
});

describe('useDocumentLanguage', () => {
  it('keeps the page on the language shown and gives the old one back', () => {
    document.documentElement.lang = 'en';
    const tag = ref('ru');
    const scope = effectScope();
    scope.run(() => useDocumentLanguage(tag));
    expect(document.documentElement.lang).toBe('ru');
    tag.value = 'uz';
    expect(document.documentElement.lang).toBe('uz');
    scope.stop();
    expect(document.documentElement.lang).toBe('en');
  });
});

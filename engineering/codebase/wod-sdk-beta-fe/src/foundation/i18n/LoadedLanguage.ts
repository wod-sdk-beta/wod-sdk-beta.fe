import { computed, shallowReadonly, shallowRef, watch, type Ref } from 'vue';
import type { LanguageTexts } from './LanguageTexts';

/** Represents the language on the screen, which changes only once its texts are here. */
export interface LoadedLanguage<TLanguage extends string> {
  readonly language: Readonly<Ref<TLanguage>>;
  /** Shows a language once its texts have loaded; `false` when they did not and it is still the one asked for. */
  show(language: TLanguage): Promise<boolean>;
  /** Loads the texts of a language without showing it. */
  load(language: TLanguage): Promise<void>;
}

/** Creates the shown language over the texts it needs; `initial` is one whose texts are loaded. */
export function createLoadedLanguage<TLanguage extends string>(
  initial: TLanguage,
  texts: ReadonlyArray<Pick<LanguageTexts<TLanguage, object>, 'isLoaded' | 'load'>>,
): LoadedLanguage<TLanguage> {
  const shown = shallowRef(initial) as Ref<TLanguage>;
  let wanted = initial;
  const load = async (language: TLanguage) => void (await Promise.all(texts.map((one) => one.load(language))));
  return {
    language: shallowReadonly(shown),
    load,
    async show(language) {
      wanted = language;
      try {
        // Loaded texts show in the same tick, so the page is never drawn once in the old language.
        if (!texts.every((one) => one.isLoaded(language))) await load(language);
      } catch {
        if (wanted !== language) return true;
        wanted = shown.value;
        return false;
      }
      if (wanted === language) shown.value = language;
      return true;
    },
  };
}

/** Shows a remembered choice and returns a writable ref of the shown language; assigning it chooses. */
export function bindLanguageChoice<TLanguage extends string>(
  choice: Ref<TLanguage>,
  loaded: LoadedLanguage<TLanguage>,
  onFailed: () => void,
): Ref<TLanguage> {
  let isChosenHere = false;
  const show = async (next: TLanguage, isOwn: boolean) => {
    if (await loaded.show(next)) return;
    // The choice of another tab stays, since that tab may well have its texts.
    if (isOwn) choice.value = loaded.language.value;
    onFailed();
  };
  // The choice may also come from another tab, so the watch and not the setter shows it.
  watch(choice, (next) => void show(next, isChosenHere), { immediate: true, flush: 'sync' });
  return computed({
    get: () => loaded.language.value,
    set: (next: TLanguage) => {
      // What another tab chose and this one could not show is chosen again without a change.
      if (choice.value === next) return void show(next, true);
      isChosenHere = true;
      choice.value = next;
      isChosenHere = false;
    },
  });
}

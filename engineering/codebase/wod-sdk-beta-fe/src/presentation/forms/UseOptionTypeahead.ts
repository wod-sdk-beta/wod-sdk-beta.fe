import { useLocale } from '../../foundation/i18n';
import { useTypeahead, type UseTypeaheadOptions, type UseTypeaheadReturn } from '../../foundation/selection';
import { OptionSearchExtensions } from './OptionSearchExtensions';

/** Matches typed letters to the start of an option's text as the search compares them: accents do not count. */
export function useOptionTypeahead<T>(options: UseTypeaheadOptions<T>): UseTypeaheadReturn {
  const locale = useLocale();
  return useTypeahead<T>({ ...options, normalize: (text) => OptionSearchExtensions.fold(text, locale.locale.value) });
}

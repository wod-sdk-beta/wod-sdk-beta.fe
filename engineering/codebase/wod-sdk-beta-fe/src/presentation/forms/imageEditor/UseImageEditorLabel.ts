import { useLocale } from '../../../foundation/i18n';

/** Returns the editor's localized text: the `ImageEditor.{key}` message, else the English fallback. */
export function useImageEditorLabel(): (key: string, fallback: string) => string {
  const locale = useLocale();
  return (key, fallback) => locale.t(`ImageEditor.${key}`, undefined, fallback);
}

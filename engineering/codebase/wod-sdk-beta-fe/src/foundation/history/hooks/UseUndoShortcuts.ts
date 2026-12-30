// Opt-in undo and redo keys, which also fire inside text fields unless scoped or disabled.

import { toValue, type MaybeRefOrGetter } from 'vue';

import { useHotkeyMap, type HotkeyOptions } from '../../shortcuts';

import type { UndoRedoTarget } from '../HistoryCore';

/** The conventional undo chord — ⌘Z on Apple, Ctrl+Z elsewhere. */
const DefaultUndoChords: ReadonlyArray<string> = ['mod+z'];

/** The conventional redo chords — the Apple/Linux `⌘⇧Z` and the Windows `Ctrl+Y`, both bound. */
const DefaultRedoChords: ReadonlyArray<string> = ['mod+shift+z', 'mod+y'];

/** Tunes {@link useUndoShortcuts}; every {@link HotkeyOptions} field (`isEnabled`, `target`, …) applies as usual. */
export interface UndoShortcutOptions extends HotkeyOptions {
  /** Chord(s) that trigger `undo()`. Defaults to `'mod+z'`. */
  readonly undoChords?: MaybeRefOrGetter<string | ReadonlyArray<string>>;

  /** Chord(s) that trigger `redo()`. Defaults to `['mod+shift+z', 'mod+y']`. */
  readonly redoChords?: MaybeRefOrGetter<string | ReadonlyArray<string>>;
}

/** Normalises the one-or-many chord option into a list. */
function toChordList(chords: string | ReadonlyArray<string>): ReadonlyArray<string> {
  return typeof chords === 'string' ? [chords] : chords;
}

/** Binds `mod+z`, `mod+shift+z` and `mod+y` to a history; nothing is bound unless called. */
export function useUndoShortcuts(target: UndoRedoTarget, options?: UndoShortcutOptions): void {
  const { undoChords, redoChords, ...hotkeyOptions } = options ?? {};

  useHotkeyMap(() => {
    const map: Record<string, (event: KeyboardEvent) => void> = {};
    for (const chord of toChordList(toValue(undoChords) ?? DefaultUndoChords)) {
      map[chord] = () => {
        target.undo();
      };
    }
    for (const chord of toChordList(toValue(redoChords) ?? DefaultRedoChords)) {
      map[chord] = () => {
        target.redo();
      };
    }
    return map;
  }, hotkeyOptions);
}

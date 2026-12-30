// Platform-adaptive keyboard shortcuts: the chord model and the `useHotkeys` hooks.

export {
  type Chord,
  type KeyboardEventLike,
  type ChordPlatformOptions,
  Modifier,
  parseChord,
  matchesChord,
  formatChord,
  formatChordString,
} from './Chord';

export { useHotkeys, useHotkeyMap, type HotkeyMapHandler, type HotkeyOptions } from './hooks/UseHotkeys';

export * from './hooks/UseEscape';

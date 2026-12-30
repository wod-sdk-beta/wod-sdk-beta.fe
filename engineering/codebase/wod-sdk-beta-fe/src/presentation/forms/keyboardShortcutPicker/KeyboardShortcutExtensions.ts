import { Key } from '../../../foundation/dom';

/** The name a shortcut carries for the space bar, whose key is a blank. */
const SpaceName = 'Space';

/** The key of a press that only starts an accent, such as Option and E on an Apple keyboard. */
const DeadKey = 'Dead';

/** Contains the words on the modifier caps of a keyboard that is not Apple's. */
const ModifierCaps: Readonly<Record<string, string>> = { [Key.Control]: 'Ctrl' };

/** Contains the words on the modifier caps of an Apple keyboard. */
const AppleModifierCaps: Readonly<Record<string, string>> = { ...ModifierCaps, [Key.Meta]: '⌘' };

/** The key of a letter or a digit by its place on the keyboard, whatever the layout: `KeyK`, `Digit1`. */
const CodeRegex = /^(?:Key|Digit)(\w)$/;

/** A printable key of the Latin keyboard. */
const LatinKeyRegex = /^[!-~]$/;

/** Names the pressed key; Option's `˚` and a Cyrillic `л` are both the K they are printed beside. */
function nameOf({ key, code }: KeyboardEvent): string {
  if (key === Key.Space) return SpaceName;
  if (LatinKeyRegex.test(key)) return key.toUpperCase();
  const isGlyph = key.length === 1 || key === DeadKey;
  return (isGlyph && CodeRegex.exec(code)?.[1]) || (key.length === 1 ? key.toUpperCase() : key);
}

/** Extends a shortcut, the list of its key names with the modifiers first. */
export const KeyboardShortcutExtensions = {
  /** Reads the shortcut a key press makes, such as `['Meta', 'Shift', 'K']`. */
  fromEvent(event: KeyboardEvent): ReadonlyArray<string> {
    return [
      ...(event.metaKey ? [Key.Meta] : []),
      ...(event.ctrlKey ? [Key.Control] : []),
      ...(event.altKey ? [Key.Alt] : []),
      ...(event.shiftKey ? [Key.Shift] : []),
      nameOf(event),
    ];
  },

  /** Writes the keys as the reader's keyboard prints them. */
  toCaps(keys: ReadonlyArray<string>, isApple: boolean): ReadonlyArray<string> {
    const caps = isApple ? AppleModifierCaps : ModifierCaps;
    return keys.map((key) => caps[key] ?? key);
  },
} as const;

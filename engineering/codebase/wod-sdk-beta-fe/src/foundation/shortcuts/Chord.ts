// The DOM-free chord model: parses, matches and formats a key combination such as `mod+shift+k`.

import { isApplePlatform } from '../device/Platform';
import { Key } from '../dom/enums/Key';

export { isApplePlatform };

/** Defines the modifier tokens a chord string accepts. */
export const Modifier = {
  /** Refers to the platform's primary modifier: Command on Apple, Ctrl elsewhere. */
  Mod: 'mod',
  /** Refers to the Control key. */
  Ctrl: 'ctrl',
  /** Refers to the Meta key: Command on Apple, Windows elsewhere. */
  Meta: 'meta',
  /** Refers to the Shift key. */
  Shift: 'shift',
  /** Refers to the Alt or Option key. */
  Alt: 'alt',
} as const;

export type Modifier = (typeof Modifier)[keyof typeof Modifier];

/** A parsed keystroke combination — a canonical main key plus the four modifier flags. */
export interface Chord {
  /** The canonical `KeyboardEvent.key` for the main key (letters lowercased, named keys canonical, e.g. `Enter`). */
  readonly key: string;
  /** Whether Control must be held. */
  readonly ctrl: boolean;
  /** Whether Meta (⌘ / ⊞) must be held. */
  readonly meta: boolean;
  /** Whether Shift must be held. */
  readonly shift: boolean;
  /** Whether Alt / Option must be held. */
  readonly alt: boolean;
}

/** The `KeyboardEvent` fields a chord match reads — a structural subset satisfied by native DOM events. */
export type KeyboardEventLike = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'> &
  Partial<Pick<KeyboardEvent, 'code'>>;

/** A symbol such as `?`, which some keyboards type with Shift. */
const SymbolKeyRegex = /^[^\p{L}\p{N}\s]$/u;

/** A letter or a digit of the basic Latin set, which has a physical key code. */
const LatinKeyRegex = /^[a-z0-9]$/i;

/** Named-key aliases (case-insensitive) → canonical `KeyboardEvent.key` — `esc`/`up`/`del` for the verbose form. */
const KeyAliases: Readonly<Record<string, string>> = {
  esc: Key.Escape,
  escape: Key.Escape,
  enter: Key.Enter,
  return: Key.Enter,
  space: Key.Space,
  spacebar: Key.Space,
  tab: Key.Tab,
  backspace: Key.Backspace,
  delete: Key.Delete,
  del: Key.Delete,
  up: Key.ArrowUp,
  down: Key.ArrowDown,
  left: Key.ArrowLeft,
  right: Key.ArrowRight,
  home: Key.Home,
  end: Key.End,
  pageup: Key.PageUp,
  pagedown: Key.PageDown,
  // `+` is the token separator, so spell the literal plus key as `plus`.
  plus: '+',
};

/** Options shared by the platform-sensitive chord helpers. */
export interface ChordPlatformOptions {
  /** Forces Apple vs non-Apple resolution (for `mod` and formatting); defaults to runtime detection. */
  readonly isApplePlatform?: boolean;
}

/** Normalizes one non-modifier token to a canonical `KeyboardEvent.key`. */
function normalizeKey(token: string): string {
  const alias = KeyAliases[token];
  if (alias !== undefined) return alias;
  // Function keys: `f1`..`f12` → `F1`..`F12`.
  if (/^f\d{1,2}$/.test(token)) return token.toUpperCase();
  // Single character (letter / digit / symbol) is already its own `key` (letters compared case-insensitively).
  return token;
}

/**
 * Parses a chord string such as `mod+shift+k`; write `plus` for the `+` key.
 * @remarks Throws without a non-modifier key.
 */
export function parseChord(input: string, options?: ChordPlatformOptions): Chord {
  const apple = options?.isApplePlatform ?? isApplePlatform();
  const tokens = input
    .split('+')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);

  let ctrl = false;
  let meta = false;
  let shift = false;
  let alt = false;
  let key = '';

  for (const token of tokens) {
    switch (token) {
      case 'mod':
        if (apple) meta = true;
        else ctrl = true;
        break;
      case 'cmd':
      case 'command':
      case 'meta':
      case 'super':
      case 'win':
      case 'windows':
      case '⌘':
        meta = true;
        break;
      case 'ctrl':
      case 'control':
      case '^':
        ctrl = true;
        break;
      case 'shift':
      case '⇧':
        shift = true;
        break;
      case 'alt':
      case 'option':
      case 'opt':
      case '⌥':
        alt = true;
        break;
      default:
        key = normalizeKey(token);
    }
  }

  if (key === '') throw new Error(`Invalid chord "${input}": no non-modifier key`);
  return { key, ctrl, meta, shift, alt };
}

/** Tests the main key, read from its physical code where Option on a Mac made it type another character. */
function isMainKey(event: KeyboardEventLike, chord: Chord): boolean {
  if (event.key.toLowerCase() === chord.key.toLowerCase()) return true;
  if (!chord.alt || !LatinKeyRegex.test(chord.key) || LatinKeyRegex.test(event.key)) return false;
  return event.code === `Key${chord.key.toUpperCase()}` || event.code === `Digit${chord.key}`;
}

/**
 * Tests whether a keyboard event satisfies a chord: the main key in any case, and exactly its modifiers.
 * @remarks A symbol such as `?` matches with Shift held, since the layout decides whether Shift types it.
 */
export function matchesChord(event: KeyboardEventLike, chord: Chord): boolean {
  return (
    event.ctrlKey === chord.ctrl &&
    event.metaKey === chord.meta &&
    (event.shiftKey === chord.shift || (event.shiftKey && SymbolKeyRegex.test(chord.key))) &&
    event.altKey === chord.alt &&
    isMainKey(event, chord)
  );
}

/** Arrow/space display glyphs used when rendering a chord. */
const DisplayKeys: Readonly<Record<string, string>> = {
  [Key.ArrowUp]: '↑',
  [Key.ArrowDown]: '↓',
  [Key.ArrowLeft]: '←',
  [Key.ArrowRight]: '→',
  [Key.Space]: 'Space',
  [Key.Enter]: '↵',
};

/** Renders a chord's main key for display — glyph for arrows/space/enter, uppercased single letters, else as-is. */
function displayKey(key: string): string {
  const glyph = DisplayKeys[key];
  if (glyph !== undefined) return glyph;
  return key.length === 1 ? key.toUpperCase() : key;
}

/** Formats a chord for a `<kbd>` hint in each platform's symbols and modifier order. */
export function formatChord(chord: Chord, options?: ChordPlatformOptions): string {
  const apple = options?.isApplePlatform ?? isApplePlatform();

  if (apple) {
    let out = '';
    if (chord.ctrl) out += '⌃';
    if (chord.alt) out += '⌥';
    if (chord.shift) out += '⇧';
    if (chord.meta) out += '⌘';
    return out + displayKey(chord.key);
  }

  const parts: Array<string> = [];
  if (chord.ctrl) parts.push('Ctrl');
  if (chord.alt) parts.push('Alt');
  if (chord.shift) parts.push('Shift');
  if (chord.meta) parts.push('Win');
  parts.push(displayKey(chord.key));
  return parts.join('+');
}

/** Convenience: parse then format a chord string in one step (`formatChordString('mod+k')` → `⌘K` / `Ctrl+K`). */
export function formatChordString(input: string, options?: ChordPlatformOptions): string {
  return formatChord(parseChord(input, options), options);
}

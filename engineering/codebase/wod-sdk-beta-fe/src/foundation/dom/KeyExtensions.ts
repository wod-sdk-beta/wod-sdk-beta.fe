import { Key } from './enums/Key';

/** Defines the arrow keys that move along a row, in reading order. */
export interface InlineKeys {
  /** The arrow toward the next item. */
  readonly next: Key;

  /** The arrow toward the previous item. */
  readonly previous: Key;
}

/** Contains the keys that only change what another key does, held or switched on. */
const ModifierKeys: ReadonlySet<string> = new Set([
  Key.Shift,
  Key.Control,
  Key.Alt,
  Key.Meta,
  'AltGraph',
  'CapsLock',
  'Fn',
  'FnLock',
  'NumLock',
  'ScrollLock',
]);

/** The key code of a key the IME takes, all Safari marks the Enter that confirms a conversion with. */
const ImeKeyCode = 229;

/** @internal Checks what `KeyExtensions.isComposing` does; alone, it leaves the other key tests out of a bundle. */
export function isComposing(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === ImeKeyCode;
}

/** @internal Checks what `KeyExtensions.isActivation` does; alone, it leaves the other key tests out of a bundle. */
export function isActivation(event: KeyboardEvent): boolean {
  return event.key === Key.Enter || event.key === Key.Space;
}

/** Extends `KeyboardEvent` for the key tests interactive components share. */
export const KeyExtensions = {
  /** Checks whether the key belongs to an IME conversion, the Enter that confirms it included. */
  isComposing,

  /** Checks whether the key activates a control: Enter or Space, as on a native button. */
  isActivation,

  /** Checks whether the key only modifies another one: Shift, Control, Alt, Meta, AltGr, or a lock key. */
  isModifier(event: KeyboardEvent): boolean {
    return ModifierKeys.has(event.key);
  },

  /** Returns the arrow keys that move to the next and the previous item of a row. */
  inlineKeys(isRtl: boolean): InlineKeys {
    return isRtl
      ? { next: Key.ArrowLeft, previous: Key.ArrowRight }
      : { next: Key.ArrowRight, previous: Key.ArrowLeft };
  },
} as const;

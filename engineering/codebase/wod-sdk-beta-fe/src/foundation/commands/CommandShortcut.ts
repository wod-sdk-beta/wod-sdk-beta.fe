// Formats a command's chord for display with the same parser that binds it.

import { formatChordString, type ChordPlatformOptions } from '../shortcuts';

import type { Command } from './Command';

/**
 * Formats a command's chord for display, such as `Ctrl+K`.
 * @remarks Returns `undefined` with no shortcut and the raw string for one the parser rejects.
 */
export function commandShortcutLabel(command: Command, options?: ChordPlatformOptions): string | undefined {
  const shortcut = command.shortcut;
  if (shortcut === undefined) return undefined;
  try {
    return formatChordString(shortcut, options);
  } catch {
    return shortcut;
  }
}

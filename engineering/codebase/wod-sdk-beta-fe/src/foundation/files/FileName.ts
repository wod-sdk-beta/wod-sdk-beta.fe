import { sliceText } from '../formatters/Text';

/** Returns the lower-cased extension without its dot; `''` for a dotfile or a trailing dot. */
export function fileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === filename.length - 1) return '';
  return filename.slice(lastDot + 1).toLowerCase();
}

/** Returns the name without its extension; a dotfile is kept whole. */
export function fileBaseName(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === filename.length - 1) return filename;
  return filename.slice(0, lastDot);
}

/** Defines how a download name is made safe. */
export interface SafeFileNameOptions {
  /** What replaces each illegal run, `-` by default. */
  readonly replacement?: string;

  /** The longest name, its extension kept; 255 by default. */
  readonly maxLength?: number;
}

/** The C0 control characters and DEL, as escapes so this file holds no control byte. */
// eslint-disable-next-line no-control-regex -- stripping control chars is the point of this pattern
const ControlCharacters = new RegExp('[\\u0000-\\u001f\\u007f]', 'g');

/** The path separators and the characters Windows reserves. */
const ReservedCharacters = /[/\\<>:"|?*]+/g;

/**
 * Makes a name safe on Windows, macOS and Linux; `'file'` when nothing usable is left.
 *
 * @remarks Drops reserved and control characters, collapses whitespace and trims dots and spaces.
 */
export function safeFileName(name: string, options?: SafeFileNameOptions): string {
  const replacement = (options?.replacement ?? '-').replace(ControlCharacters, '').replace(ReservedCharacters, '-');
  const requestedLength = options?.maxLength ?? 255;
  const maxLength = Number.isFinite(requestedLength) ? Math.max(1, Math.trunc(requestedLength)) : 255;

  const cleaned = name
    .replace(ControlCharacters, '')
    .replace(ReservedCharacters, () => replacement)
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .trim();

  if (cleaned === '') return 'file'.slice(0, maxLength);
  if (cleaned.length <= maxLength) return cleaned;

  // The extension is kept, so the file still opens with the right handler.
  const extension = fileExtension(cleaned);
  if (extension === '') return sliceText(cleaned, maxLength).replace(/[.\s]+$/g, '') || 'file'.slice(0, maxLength);

  const suffix = `.${extension}`;
  if (suffix.length >= maxLength)
    return sliceText(cleaned, maxLength).replace(/[.\s]+$/g, '') || 'file'.slice(0, maxLength);
  const headLength = maxLength - suffix.length;
  return sliceText(fileBaseName(cleaned), headLength) + suffix;
}

import { Align, type InlineSide } from '../styles/enums/Align';

/** The boundary between a lower-case and an upper-case letter: `rateLimited`. */
const CamelCaseBoundaryRegex = /([a-z])([A-Z])/g;

/** The underscores and dashes a code joins words with. */
const WordSeparatorsRegex = /[_-]+/g;

/** The punctuation that ends a sentence. */
const SentenceEndRegex = /[.!?…]$/;

/** The first half of a character cut in two, such as an emoji. */
const CutCharacterRegex = /[\uD800-\uDBFF]$/;

/** @internal Returns the first `length` characters of a text, one fewer where that would halve an emoji. */
export function sliceText(text: string, length: number): string {
  return text.slice(0, length).replace(CutCharacterRegex, '');
}

/** Defines how a long text is cut. */
export interface TruncateOptions {
  /** What ends a cut text, `…` by default. */
  readonly ellipsis?: string;

  /** Cuts back to the last space so no word is split; off by default. */
  readonly keepWords?: boolean;
}

/** Cuts a text to `maxLength` characters, the ellipsis included. */
export function truncate(text: string, maxLength: number, options?: TruncateOptions): string {
  if (maxLength < 0) throw new RangeError(`truncate: maxLength must be ≥ 0, got ${maxLength}`);
  if (text.length <= maxLength) return text;

  const ellipsis = options?.ellipsis ?? '…';
  if (maxLength <= ellipsis.length) return ellipsis.slice(0, maxLength);

  let end = maxLength - ellipsis.length;
  let head = sliceText(text, end);
  if (options?.keepWords === true) {
    const lastSpace = head.lastIndexOf(' ');
    if (lastSpace > 0) {
      end = lastSpace;
      head = sliceText(text, end);
    }
  }
  return head.trimEnd() + ellipsis;
}

/** Upper-cases the first character and leaves the rest. */
export function capitalize(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/** Writes a code such as `pageLimit` or `rate_limited` as lower-case words. */
export function codeToWords(code: string): string {
  return code.replace(CamelCaseBoundaryRegex, '$1 $2').replace(WordSeparatorsRegex, ' ').trim().toLowerCase();
}

/** Gives a message a capital and a closing stop; a blank one stays empty. */
export function toSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const capital = capitalize(trimmed);
  return SentenceEndRegex.test(capital) ? capital : `${capital}.`;
}

/** Upper-cases the first letter of every word and lower-cases the rest. */
export function titleCase(text: string): string {
  return text
    .split(/(\s+)/)
    .map((part) =>
      /\s/.test(part) || part.length === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
    )
    .join('');
}

/** Defines how a slug is built. */
export interface SlugifyOptions {
  /** The literal word separator, `-` by default; empty joins the words. */
  readonly separator?: string;
}

/** Builds a URL slug of ASCII letters and digits: `Héllo, World!` gives `hello-world`. */
export function slugify(text: string, options?: SlugifyOptions): string {
  const separator = options?.separator ?? '-';
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // Combining marks that NFKD splits off.
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
    .replace(/[^a-z0-9]+/g, () => separator);
}

/** Defines how many initials a name gives. */
export interface InitialsOptions {
  /** The most initials, 2 by default. */
  readonly max?: number;
}

/** Returns the initials of the first words and the last: `John Ronald Tolkien` gives `JT`. */
export function initials(name: string, options?: InitialsOptions): string {
  const max = Math.max(1, options?.max ?? 2);
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) return '';

  // The last word is always taken, so a long name reads first and last.
  const last = words[words.length - 1] as string;
  const picked = words.length <= max ? words : [...words.slice(0, max - 1), last];
  return picked
    .slice(0, max)
    .map((word) => String.fromCodePoint(word.codePointAt(0)!).toUpperCase())
    .join('');
}

/** Defines how a secret is masked. */
export interface MaskOptions {
  /** The characters left visible, 4 by default; an invalid count masks all. */
  readonly visible?: number;

  /** The mask character, `•` by default. */
  readonly mask?: string;

  /** The end that stays visible, the last characters by default. */
  readonly side?: InlineSide;
}

/** Masks all but `visible` characters; a text no longer than that is masked whole. */
export function maskString(text: string, options?: MaskOptions): string {
  const requestedVisible = options?.visible ?? 4;
  const visible = Number.isInteger(requestedVisible) && requestedVisible >= 0 ? requestedVisible : 0;
  const maskChar = options?.mask ?? '•';
  const side = options?.side ?? Align.End;

  if (text.length <= visible) return maskChar.repeat(text.length);

  const masked = maskChar.repeat(text.length - visible);
  return side === Align.Start ? text.slice(0, visible) + masked : masked + text.slice(text.length - visible);
}

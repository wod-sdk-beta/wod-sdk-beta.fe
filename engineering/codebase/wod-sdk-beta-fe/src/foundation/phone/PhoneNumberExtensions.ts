import { PhoneCountries, type PhoneCountry } from './PhoneCountries';
import { PhoneFormats, type PhoneFormat } from './PhoneFormats';

/** Defines a value's country and national digits. */
export interface PhoneNumberParts {
  /** The country its dial prefix names, or the fallback. */
  readonly iso: string;
  /** The digits after the dial code, or all of them without a match. */
  readonly national: string;
}

/** Defines the national digit counts a numbering plan accepts. */
export interface PhoneLengthRange {
  /** The fewest national digits. */
  readonly min: number;
  /** The most national digits, `min` for a fixed-length plan. */
  readonly max: number;
}

/** Defines one edit of the national field as the browser left it. */
export interface PhoneNationalEditInput {
  /** The field text after the edit. */
  readonly text: string;
  /** The caret offset in `text`. */
  readonly caret: number;
  /** The national digits before the edit. */
  readonly previousDigits: string;
  /** The `InputEvent.inputType`; a deletion steps over a separator. */
  readonly inputType?: string;
  /** The country's format, whose `length` caps the digits. */
  readonly format: PhoneFormat;
}

/** Defines the result of one edit. */
export interface PhoneNationalEdit {
  /** The national digits after the edit. */
  readonly digits: string;
  /** The display text: the digits through the mask. */
  readonly text: string;
  /** The caret offset in `text`, after the same digits as before. */
  readonly caret: number;
}

/** Defines an international number read from pasted or autofilled text. */
export interface PhoneInternationalNumber {
  /** The allowed country its dial prefix names, or `null` when none does. */
  readonly country: PhoneCountry | null;
  /** The E.164 value: `+` and every digit of the text. */
  readonly e164: string;
}

/** Extends E.164 values: country lookup, length rules, display and editing. */
export const PhoneNumberExtensions = {
  /** @internal E.164 caps a number, dial code included, at 15 digits. */
  MaxDigits: 15,
  /** @internal The fewest national digits of an unlisted plan, Austria's shortest. */
  MinNationalDigits: 4,
  /** @internal The group size of the fallback mask. */
  GroupSize: 3,
  /** @internal The mask character that takes one digit. */
  DigitSlot: 'X',
  /** @internal Every non-digit. */
  NonDigit: /\D/g,
  /** @internal An E.164 value: `+`, then digits, the first not `0`. */
  E164Pattern: /^\+[1-9]\d*$/,

  /** Removes every non-digit. */
  digitsOf(text: string): string {
    return text.replace(PhoneNumberExtensions.NonDigit, '');
  },

  /** Returns the known countries of the codes in order; none known reads as every country. */
  resolveCountries(isos: ReadonlyArray<string> | undefined): ReadonlyArray<PhoneCountry> {
    if (!isos) return PhoneCountries;

    const known = [...new Set(isos)]
      .map((iso) => PhoneCountries.find((c) => c.iso === iso))
      .filter((c): c is PhoneCountry => c !== undefined);
    return known.length > 0 ? known : PhoneCountries;
  },

  /** Returns the national digits a country accepts: its fixed length, else up to the E.164 cap. */
  lengthOf(country: PhoneCountry): PhoneLengthRange {
    const format = PhoneFormats[country.iso];
    if (format) return { min: format.length, max: format.length };

    return {
      min: PhoneNumberExtensions.MinNationalDigits,
      max: PhoneNumberExtensions.MaxDigits - PhoneNumberExtensions.digitsOf(country.dial).length,
    };
  },

  /** Returns a country's format, else groups of three up to the E.164 cap. */
  formatOf(country: PhoneCountry): PhoneFormat {
    const format = PhoneFormats[country.iso];
    if (format) return format;

    const length = PhoneNumberExtensions.lengthOf(country).max;
    const slots = Array.from({ length }, (_, index) =>
      index > 0 && index % PhoneNumberExtensions.GroupSize === 0
        ? ` ${PhoneNumberExtensions.DigitSlot}`
        : PhoneNumberExtensions.DigitSlot,
    );
    return { mask: slots.join(''), length };
  },

  /** Lays digits into the mask; digits past it follow unmasked. */
  formatNational(digits: string, format: PhoneFormat): string {
    let text = '';
    let next = 0;
    for (const slot of format.mask) {
      if (next >= digits.length) break;
      if (slot === PhoneNumberExtensions.DigitSlot) {
        text += digits[next];
        next += 1;
      } else {
        text += slot;
      }
    }

    return text + digits.slice(next);
  },

  /** Returns the offset after the `count`-th digit, the end when there are fewer. */
  caretAfterDigits(text: string, count: number): number {
    if (count <= 0) return 0;

    let seen = 0;
    for (let index = 0; index < text.length; index++) {
      if (text[index]! >= '0' && text[index]! <= '9') seen += 1;
      if (seen === count) return index + 1;
    }
    return text.length;
  },

  /**
   * Applies one edit of the national field and keeps the caret after the same digit.
   *
   * @remarks Non-digits and digits past the length are dropped; a deletion steps over a separator.
   */
  editNational(input: PhoneNationalEditInput): PhoneNationalEdit {
    const { format, previousDigits } = input;
    let digits = PhoneNumberExtensions.digitsOf(input.text);
    let before = PhoneNumberExtensions.digitsOf(input.text.slice(0, input.caret)).length;

    // One deleted character with the digits whole was a separator, so the deletion moves on to the digit.
    const previousText = PhoneNumberExtensions.formatNational(previousDigits, format);
    if (digits === previousDigits && previousText.length - input.text.length === 1) {
      if (input.inputType === 'deleteContentBackward' && before > 0) {
        digits = digits.slice(0, before - 1) + digits.slice(before);
        before -= 1;
      } else if (input.inputType === 'deleteContentForward' && before < digits.length) {
        digits = digits.slice(0, before) + digits.slice(before + 1);
      }
    }

    // The digits past the cap are the ones just inserted, right before the caret.
    const excess = digits.length - Math.max(format.length, previousDigits.length);
    if (excess > 0) {
      const dropped = Math.min(excess, before);
      digits = digits.slice(0, before - dropped) + digits.slice(before);
      before -= dropped;
    }

    const text = PhoneNumberExtensions.formatNational(digits, format);
    return { digits, text, caret: PhoneNumberExtensions.caretAfterDigits(text, before) };
  },

  /**
   * Returns the country of an E.164 value: `preferredIso` when its code matches, else the longest match.
   *
   * @remarks The preference keeps a shared `+1` or `+7` on the reader's pick.
   */
  countryOf(value: string, countries: ReadonlyArray<PhoneCountry>, preferredIso?: string): PhoneCountry | null {
    if (!value.startsWith('+')) return null;

    const preferred = preferredIso === undefined ? undefined : countries.find((c) => c.iso === preferredIso);
    if (preferred && value.startsWith(preferred.dial)) return preferred;

    // The stable sort keeps countries of one code length in list order.
    const longestFirst = [...countries].sort((a, b) => b.dial.length - a.dial.length);
    return longestFirst.find((c) => value.startsWith(c.dial)) ?? null;
  },

  /** Splits an E.164 value into country and national digits. */
  split(value: string, countries: ReadonlyArray<PhoneCountry>, fallbackIso: string): PhoneNumberParts {
    if (!value) return { iso: fallbackIso, national: '' };

    const country = PhoneNumberExtensions.countryOf(value, countries);
    if (!country) return { iso: fallbackIso, national: PhoneNumberExtensions.digitsOf(value) };

    return { iso: country.iso, national: PhoneNumberExtensions.digitsOf(value.slice(country.dial.length)) };
  },

  /** Reads an international number from free text such as `+998 99 663-25-82`. */
  parseInternational(
    text: string,
    countries: ReadonlyArray<PhoneCountry>,
    preferredIso?: string,
  ): PhoneInternationalNumber {
    const e164 = `+${PhoneNumberExtensions.digitsOf(text)}`;
    return { country: PhoneNumberExtensions.countryOf(e164, countries, preferredIso), e164 };
  },

  /** Strips a dial code typed without `+`, when the digits are it and a full fixed-length number. */
  withoutDialCode(digits: string, country: PhoneCountry): string {
    const format = PhoneFormats[country.iso];
    const dial = PhoneNumberExtensions.digitsOf(country.dial);
    if (!format || digits.length !== dial.length + format.length || !digits.startsWith(dial)) return digits;

    return digits.slice(dial.length);
  },
} as const;

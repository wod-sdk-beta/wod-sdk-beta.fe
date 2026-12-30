// String formats, deliberately pragmatic (Validator.spec.md); none is a full specification.

import { PhoneNumberExtensions } from '../phone';
import { ValidationCode } from './RuleCodes';
import { invalid } from './ValidationOutcome';
import { string, StringValidator } from './Primitives';

/** One `@`, no whitespace and non-empty domain labels; no label holds a `.`, so matching stays linear. */
const EmailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

/** The longest address read, per RFC 5321; a longer one never reaches the pattern. */
const EmailMaxLength = 254;

/** The RFC 4122 layout with a version of 1 to 8; the nil UUID fails. */
const UuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$(?![\s\S])/i;

/** A `YYYY-MM-DD` calendar date. */
const IsoDatePattern = /^\d{4}-\d{2}-\d{2}$(?![\s\S])/;

/** Accepts an email-shaped string: a typo check, not RFC 5322. */
export function email(message = 'must be a valid email address'): StringValidator {
  return string().refine(
    (value) => value.length <= EmailMaxLength && EmailPattern.test(value),
    message,
    ValidationCode.Email,
    {
      pattern: EmailPattern.source,
    },
  );
}

/** Accepts a string `URL` parses; any scheme passes, so restrict it before it reaches an `href`. */
export function url(message = 'must be a valid URL'): StringValidator {
  return string().refine(
    (value) => {
      try {
        void new URL(value);
        return true;
      } catch {
        return false;
      }
    },
    message,
    ValidationCode.Url,
  );
}

/** Accepts an RFC 4122 UUID in any case; the nil UUID fails. */
export function uuid(message = 'must be a valid UUID'): StringValidator {
  return string().pattern(UuidPattern, message, ValidationCode.Uuid);
}

/** Accepts a `YYYY-MM-DD` date that exists; not a timestamp. */
export function isoDate(message = 'must be a valid ISO date (YYYY-MM-DD)'): StringValidator {
  return string()
    .pattern(IsoDatePattern, message, ValidationCode.IsoDate)
    .refine(
      (value) => {
        const parts = value.split('-');
        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        // A UTC round trip: `2025-02-30` lands on another date.
        const parsed = new Date(0);
        parsed.setUTCFullYear(year, month - 1, day);
        return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
      },
      message,
      ValidationCode.IsoDate,
    );
}

/** Defines the options of the `phone` rule. */
export interface PhoneRuleOptions {
  /** The ISO codes a number may come from; every known country when omitted. */
  readonly countries?: ReadonlyArray<string>;
  /** Accepts the empty string of a cleared control; by default it fails as `required`. */
  readonly isOptional?: boolean;
  /** Replaces a `phone` failure's message; a form's catalogue still comes first. */
  readonly message?: string;
}

/**
 * Accepts an E.164 value with its country's digit count; a length check, not a proof the number exists.
 *
 * @param options The countries, optionality and message.
 */
export function phone(options: PhoneRuleOptions = {}): StringValidator {
  const countries = PhoneNumberExtensions.resolveCountries(options.countries);
  const text = string();

  return new StringValidator('phone', (value, path) => {
    const parsed = text.parseAt(value, path);
    if (!parsed.ok) return parsed;

    const number = parsed.value;
    if (number === '') {
      return options.isOptional ? parsed : invalid([{ path, message: 'is required', code: ValidationCode.Required }]);
    }

    const country = PhoneNumberExtensions.E164Pattern.test(number)
      ? PhoneNumberExtensions.countryOf(number, countries)
      : null;
    if (!country) {
      return invalid([
        { path, message: options.message ?? 'must be a valid phone number', code: ValidationCode.Phone },
      ]);
    }

    const digits = number.length - country.dial.length;
    const { min, max } = PhoneNumberExtensions.lengthOf(country);
    if (digits >= min && digits <= max) return parsed;

    const fixed = min === max;
    return invalid([
      {
        path,
        message:
          options.message ??
          (fixed
            ? `must have ${min} digits after ${country.dial}`
            : `must have ${min} to ${max} digits after ${country.dial}`),
        code: ValidationCode.Phone,
        params: fixed
          ? { country: country.iso, dial: country.dial, length: min }
          : { country: country.iso, dial: country.dial, min, max },
      },
    ]);
  });
}

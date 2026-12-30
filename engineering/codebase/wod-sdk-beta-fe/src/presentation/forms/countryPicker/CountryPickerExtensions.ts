import { createCollator, isRegionCode, regionFlag, regionName } from '../../../foundation/i18n';
import type { PickerOption } from '../PickerOption';

/** Defines one offered country, whose value is its uppercase ISO 3166-1 alpha-2 code. */
export interface CountryOption extends PickerOption<string> {
  /** The name in the picker's locale, English where the runtime has none. */
  readonly name: string;

  /** The flag emoji. */
  readonly flag: string;
}

/** Contains the code list and the option builder of a `CountryPicker`. */
export const CountryPickerExtensions = {
  /** Builds the option of one code: its flag and name, found by its local name, its English name and its code. */
  toOption(code: string, locale: string): CountryOption {
    const name = regionName(code, locale);
    const flag = regionFlag(code);
    return {
      value: code,
      label: `${flag} ${name}`,
      name,
      flag,
      searchText: `${name} ${regionName(code, 'en')} ${code}`,
    };
  },

  /** Builds the options of codes, ordered by name for a locale. */
  toSortedOptions(codes: ReadonlyArray<string>, locale: string): Array<CountryOption> {
    return codes
      .map((code) => CountryPickerExtensions.toOption(code, locale))
      .sort((left, right) => CountryPickerExtensions.compare(left, right, locale));
  },

  /** Uppercases a list of codes, dropping unknown ones and duplicates. `undefined` stays `undefined`. */
  normalizeCodes(codes: ReadonlyArray<string> | undefined): ReadonlyArray<string> | undefined {
    return codes && [...new Set(codes.map((code) => code.toUpperCase()).filter(isRegionCode))];
  },

  /** Compares two countries by name for a locale, English when the runtime rejects the locale. */
  compare(left: CountryOption, right: CountryOption, locale: string): number {
    try {
      return createCollator(locale).compare(left.name, right.name);
    } catch {
      return createCollator('en').compare(left.name, right.name);
    }
  },
} as const;

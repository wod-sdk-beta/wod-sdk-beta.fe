import { isRegionCode, RegionCodes, regionName } from '../../../foundation/i18n';
import { OptionSearchExtensions } from '../OptionSearchExtensions';

/** Extends the texts a browser fills in with the codes an address stores. */
export const AddressAutofillExtensions = {
  /** Returns the country a text stands for: its code in any case, or its name in one of the languages. */
  countryOf(text: string, languages: ReadonlyArray<string>): string | undefined {
    const wanted = text.trim();
    if (isRegionCode(wanted.toUpperCase())) return wanted.toUpperCase();
    for (const language of languages) {
      const fold = (name: string): string => OptionSearchExtensions.fold(name, language);
      const code = RegionCodes.find((region) => fold(regionName(region, language)) === fold(wanted));
      if (code) return code;
    }
    return undefined;
  },

  /** Returns the region a text stands for: its code in any case, when the country lists it. */
  regionOf(text: string, regions: ReadonlyArray<string>): string | undefined {
    const wanted = text.trim().toUpperCase();
    return regions.find((region) => region === wanted);
  },
} as const;

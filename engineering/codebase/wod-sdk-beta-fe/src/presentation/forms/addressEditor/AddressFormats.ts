/** The country of an address outside the ISO 3166-1 list, a code the standard leaves to its users. */
export const OtherCountry = 'XX';

/** Defines how the addresses of one country name their region and postal code. */
export interface AddressFormat {
  /** The country's own English word for its region; without it the word is "Region". */
  readonly regionLabel?: string;

  /** The country's own English word for its postal code; without it the word is "Postal code". */
  readonly postalLabel?: string;

  /** The codes of the regions, where the reader picks one. Without them the region is typed. */
  readonly regions?: ReadonlyArray<string>;
}

const DefaultFormat: AddressFormat = {};

const UnitedStates =
  'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA ' +
  'RI SC SD TN TX UT VT VA WA WV WI WY';
const CanadianProvinces = 'AB BC MB NB NL NS NT NU ON PE QC SK YT';

/** Contains the formats that differ from the default one, by ISO 3166-1 alpha-2 code. */
const Formats: Readonly<Record<string, AddressFormat>> = {
  US: { regionLabel: 'State', postalLabel: 'ZIP code', regions: UnitedStates.split(' ') },
  CA: { regionLabel: 'Province', postalLabel: 'Postal code', regions: CanadianProvinces.split(' ') },
  GB: { regionLabel: 'County', postalLabel: 'Postcode' },
  DE: { regionLabel: 'Bundesland', postalLabel: 'PLZ' },
  FR: { regionLabel: 'Région', postalLabel: 'Code postal' },
  AU: { regionLabel: 'State', postalLabel: 'Postcode' },
  JP: { regionLabel: 'Prefecture', postalLabel: '〒' },
};

/** Returns the format of a country's addresses, the default one for a country with none of its own. */
export function addressFormatOf(country: string): AddressFormat {
  return Formats[country] ?? DefaultFormat;
}

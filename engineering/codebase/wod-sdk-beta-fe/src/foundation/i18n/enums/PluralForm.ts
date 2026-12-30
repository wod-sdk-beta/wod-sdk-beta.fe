/** Defines the forms a counted noun takes, by their CLDR names. */
export const PluralForm = {
  /** Refers to the form of one: `1 day`, `21 день`. */
  One: 'one',
  /** Refers to the form of a few: `3 дня`. */
  Few: 'few',
  /** Refers to the form of many: `5 дней`. */
  Many: 'many',
  /** Refers to every other number, and to the only form of a language without plural forms. */
  Other: 'other',
} as const;

export type PluralForm = (typeof PluralForm)[keyof typeof PluralForm];

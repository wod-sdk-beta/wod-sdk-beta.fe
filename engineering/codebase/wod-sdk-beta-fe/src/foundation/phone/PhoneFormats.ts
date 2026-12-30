/** Defines how a country's national number reads and how long it is. */
export interface PhoneFormat {
  /** `X` takes a digit; a separator shows only once a digit follows it. */
  readonly mask: string;
  /** The national digits, without the dial code and any trunk prefix. */
  readonly length: number;
}

// Only fixed-length plans whose grouping is certain; any other country reads as groups of three.

/** The national formats by ISO 3166-1 alpha-2 code. */
export const PhoneFormats: Readonly<Record<string, PhoneFormat>> = Object.freeze({
  US: { mask: '(XXX) XXX-XXXX', length: 10 },
  CA: { mask: '(XXX) XXX-XXXX', length: 10 },
  AU: { mask: 'XXX XXX XXX', length: 9 },
  FR: { mask: 'X XX XX XX XX', length: 9 },
  ES: { mask: 'XXX XX XX XX', length: 9 },
  CH: { mask: 'XX XXX XX XX', length: 9 },
  NO: { mask: 'XXX XX XXX', length: 8 },
  DK: { mask: 'XX XX XX XX', length: 8 },
  PT: { mask: 'XXX XXX XXX', length: 9 },
  PL: { mask: 'XXX XXX XXX', length: 9 },
  CZ: { mask: 'XXX XXX XXX', length: 9 },
  GR: { mask: 'XXX XXX XXXX', length: 10 },
  TR: { mask: '(XXX) XXX XX XX', length: 10 },
  RU: { mask: '(XXX) XXX-XX-XX', length: 10 },
  UA: { mask: 'XX XXX XX XX', length: 9 },
  UZ: { mask: 'XX XXX XX XX', length: 9 },
  KZ: { mask: '(XXX) XXX-XX-XX', length: 10 },
  KG: { mask: 'XXX XXX XXX', length: 9 },
  ZA: { mask: 'XX XXX XXXX', length: 9 },
  KE: { mask: 'XXX XXX XXX', length: 9 },
  IN: { mask: 'XXXXX XXXXX', length: 10 },
  SG: { mask: 'XXXX XXXX', length: 8 },
  HK: { mask: 'XXXX XXXX', length: 8 },
  CL: { mask: 'X XXXX XXXX', length: 9 },
  CO: { mask: 'XXX XXX XXXX', length: 10 },
  MX: { mask: 'XX XXXX XXXX', length: 10 },
});

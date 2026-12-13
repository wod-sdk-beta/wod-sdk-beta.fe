// The shared rule-code vocabulary and the FluentValidation alias tables, with no imports. They live apart
// from `Messages.ts` (the catalogue, which reads `ExactNumber`) so the http error path can normalize a
// server's rule codes without pulling `foundation/numbers` and bignumber.js into every client that
// reads a problem body. `Messages.ts` re-exports every name here, so `validators` is unchanged.

/** A field-level failure widened to carry its machine tag — the channel a catalogue can key on. */
export interface FieldIssue {
  /** The authoring or server message. Always present; used verbatim when no catalogue entry matches. */
  readonly message: string;
  /** The normalized rule code (`required`, `min`, `pattern`, …). Absent when the source reported none. */
  readonly code?: string;
  /** The rule's own operands (`{ max: 50 }`), normalized to the vocabulary's names. */
  readonly params?: Readonly<Record<string, unknown>>;
}

/**
 * The rule codes this ecosystem speaks. The client's own validators report a subset (`type`, `min`,
 * `pattern`, …); the rest arrive from the server. Kept as one flat union because a catalogue keys on it
 * and a split would mean two lookups for one concept.
 */
export const ValidationCodes = [
  // shape / presence
  'required',
  'type',
  'mustBeNull',
  'mustBeEmpty',
  // size
  'min',
  'max',
  'length',
  'integer',
  'precision',
  // comparison
  'greaterThan',
  'lessThan',
  'between',
  'betweenExclusive',
  'equal',
  'notEqual',
  // shape membership
  'literal',
  'oneOf',
  'union',
  // format
  'pattern',
  'email',
  'url',
  'uuid',
  'isoDate',
  'creditCard',
  'phone',
  // escape hatches
  'custom',
  'transform',
  'internal',
] as const;

/** A member of the shared rule-code vocabulary. */
export type ValidationCode = (typeof ValidationCodes)[number];

/**
 * Maps FluentValidation's `ErrorCode` onto the shared vocabulary. Covers the built-in validators whose
 * failures reach a form; anything absent falls through with its raw code, which simply misses the
 * catalogue and renders the server's own message.
 */
export const FluentValidationCodes: Readonly<Record<string, ValidationCode>> = Object.freeze({
  NotEmptyValidator: 'required',
  NotNullValidator: 'required',
  NullValidator: 'mustBeNull',
  EmptyValidator: 'mustBeEmpty',
  MinimumLengthValidator: 'min',
  MaximumLengthValidator: 'max',
  ExactLengthValidator: 'length',
  LengthValidator: 'length',
  RegularExpressionValidator: 'pattern',
  EmailValidator: 'email',
  CreditCardValidator: 'creditCard',
  EnumValidator: 'oneOf',
  GreaterThanValidator: 'greaterThan',
  GreaterThanOrEqualValidator: 'min',
  LessThanValidator: 'lessThan',
  LessThanOrEqualValidator: 'max',
  InclusiveBetweenValidator: 'between',
  ExclusiveBetweenValidator: 'betweenExclusive',
  EqualValidator: 'equal',
  NotEqualValidator: 'notEqual',
  ScalePrecisionValidator: 'precision',
  PredicateValidator: 'custom',
  AsyncPredicateValidator: 'custom',
});

/**
 * Maps FluentValidation's message placeholders onto the vocabulary's param names, so one catalogue entry
 * reads the same operand whichever side reported it. Unlisted placeholders pass through unchanged —
 * `PropertyName` deliberately among them, since the label is resolved from the form, not the payload.
 */
export const FluentValidationParameters: Readonly<Record<string, string>> = Object.freeze({
  MinLength: 'min',
  MaxLength: 'max',
  TotalLength: 'length',
  ComparisonValue: 'comparison',
  ComparisonProperty: 'comparisonLabel',
  From: 'from',
  To: 'to',
  ExpectedPrecision: 'precision',
  ExpectedScale: 'scale',
});

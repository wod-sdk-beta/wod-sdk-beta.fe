// The rule-code vocabulary, with no imports so the http error path does not pull in `foundation/numbers`.

/** Defines a field failure with its machine tag, which a catalogue keys on. */
export interface FieldIssue {
  /** The authored or server message, used as it is when no catalogue entry matches. */
  readonly message: string;
  /** The normalized rule code; a code outside `ValidationCode` passes through. */
  readonly code?: string;
  /** The rule's operands, such as `{ max: 50 }`, under the vocabulary's names. */
  readonly params?: Readonly<Record<string, unknown>>;
}

/** Defines a rule code: the machine tag a failed rule reports, on the client and the server. */
export const ValidationCode = {
  /** Refers to a missing or blank value. */
  Required: 'required',
  /** Refers to a value of the wrong type. */
  Type: 'type',
  /** Refers to a value that must be null. */
  MustBeNull: 'mustBeNull',
  /** Refers to a value that must be empty. */
  MustBeEmpty: 'mustBeEmpty',
  /** Refers to a value below the minimum. */
  Min: 'min',
  /** Refers to a value above the maximum. */
  Max: 'max',
  /** Refers to a wrong exact length. */
  Length: 'length',
  /** Refers to a fraction where a whole number is due. */
  Integer: 'integer',
  /** Refers to too many decimal places. */
  Precision: 'precision',
  /** Refers to a value not above the comparison. */
  GreaterThan: 'greaterThan',
  /** Refers to a value not below the comparison. */
  LessThan: 'lessThan',
  /** Refers to a value outside the inclusive range. */
  Between: 'between',
  /** Refers to a value outside the exclusive range. */
  BetweenExclusive: 'betweenExclusive',
  /** Refers to a value that differs from the comparison. */
  Equal: 'equal',
  /** Refers to a value that equals the comparison. */
  NotEqual: 'notEqual',
  /** Refers to a value other than the one allowed. */
  Literal: 'literal',
  /** Refers to a value outside the allowed set. */
  OneOf: 'oneOf',
  /** Refers to a value matching no branch. */
  Union: 'union',
  /** Refers to a string that fails its pattern. */
  Pattern: 'pattern',
  /** Refers to a string that is no email address. */
  Email: 'email',
  /** Refers to a string that is no URL. */
  Url: 'url',
  /** Refers to a string that is no UUID. */
  Uuid: 'uuid',
  /** Refers to a string that is no calendar date. */
  IsoDate: 'isoDate',
  /** Refers to a string that is no card number. */
  CreditCard: 'creditCard',
  /** Refers to a string that is no phone number. */
  Phone: 'phone',
  /** Refers to a failed custom check. */
  Custom: 'custom',
  /** Refers to a failed transform. */
  Transform: 'transform',
  /** Refers to an internal rule failure. */
  Internal: 'internal',
} as const;

export type ValidationCode = (typeof ValidationCode)[keyof typeof ValidationCode];

/** Every rule code of the vocabulary. */
export const ValidationCodes: ReadonlyArray<ValidationCode> = Object.freeze(Object.values(ValidationCode));

/** Defines what a size limit counts. */
export const ValidationUnit = {
  /** Refers to the characters of a string. */
  Characters: 'characters',
  /** Refers to the items of an array. */
  Items: 'items',
  /** Refers to a point in time. */
  Instant: 'instant',
} as const;

export type ValidationUnit = (typeof ValidationUnit)[keyof typeof ValidationUnit];

/** Maps FluentValidation's `ErrorCode` onto the vocabulary; an unlisted code keeps its own name. */
export const FluentValidationCodes: Readonly<Record<string, ValidationCode>> = Object.freeze({
  NotEmptyValidator: ValidationCode.Required,
  NotNullValidator: ValidationCode.Required,
  NullValidator: ValidationCode.MustBeNull,
  EmptyValidator: ValidationCode.MustBeEmpty,
  MinimumLengthValidator: ValidationCode.Min,
  MaximumLengthValidator: ValidationCode.Max,
  ExactLengthValidator: ValidationCode.Length,
  LengthValidator: ValidationCode.Length,
  RegularExpressionValidator: ValidationCode.Pattern,
  EmailValidator: ValidationCode.Email,
  CreditCardValidator: ValidationCode.CreditCard,
  EnumValidator: ValidationCode.OneOf,
  GreaterThanValidator: ValidationCode.GreaterThan,
  GreaterThanOrEqualValidator: ValidationCode.Min,
  LessThanValidator: ValidationCode.LessThan,
  LessThanOrEqualValidator: ValidationCode.Max,
  InclusiveBetweenValidator: ValidationCode.Between,
  ExclusiveBetweenValidator: ValidationCode.BetweenExclusive,
  EqualValidator: ValidationCode.Equal,
  NotEqualValidator: ValidationCode.NotEqual,
  ScalePrecisionValidator: ValidationCode.Precision,
  PredicateValidator: ValidationCode.Custom,
  AsyncPredicateValidator: ValidationCode.Custom,
});

/** Maps FluentValidation's message placeholders onto the param names; an unlisted one passes through. */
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

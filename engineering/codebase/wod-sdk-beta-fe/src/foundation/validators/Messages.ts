// The catalogue that renders a rule code, so the client and the server word one rule the same way.

import { isExactNumber } from '../numbers/ExactNumberRegistry';

import { ValidationCode, ValidationUnit, type FieldIssue } from './RuleCodes';

export {
  type FieldIssue,
  ValidationCode,
  ValidationCodes,
  ValidationUnit,
  FluentValidationCodes,
  FluentValidationParameters,
} from './RuleCodes';

/** Defines what a catalogue entry renders from. */
export interface ValidationMessageContext {
  /** The rule code that failed. */
  readonly code: string;
  /** The rule's operands; empty when the source reported none. */
  readonly params: Readonly<Record<string, unknown>>;
  /** The form path of the failure; `''` for the form itself. */
  readonly path: string;
  /** The field's label, when the form named one. */
  readonly label?: string;
  /** The source's message; return it to defer to the source. */
  readonly message: string;
}

/** Defines the renderer of one rule code. */
export type ValidationMessageEntry = (context: ValidationMessageContext) => string;

/** Defines a renderer per rule code; an unlisted code keeps the source's message. */
export type ValidationMessageCatalogue = Readonly<Record<string, ValidationMessageEntry>>;

/** Defines the resolver of the text a field renders for one issue. */
export type ResolveValidationMessage = (issue: FieldIssue, path: string) => string;

/** Reads an operand as text: a number, or the string a JSON payload carries. */
function operand(params: Readonly<Record<string, unknown>>, key: string): string | null {
  const value = Object.hasOwn(params, key) ? params[key] : undefined;
  if (isExactNumber(value)) return value.toString();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'string' && value.length > 0) return value;
  return null;
}

/** Words a character count. */
function characters(count: string): string {
  return `${count} character${count === '1' ? '' : 's'}`;
}

/** Words an item count. */
function items(count: string): string {
  return `${count} item${count === '1' ? '' : 's'}`;
}

/**
 * The English wording, as fragments that read under a labelled field.
 *
 * @remarks An entry whose operand is missing returns the source's message.
 */
export const defaultValidationMessages: ValidationMessageCatalogue = Object.freeze({
  [ValidationCode.Required]: () => 'is required',
  [ValidationCode.Type]: (context) => context.message,
  [ValidationCode.MustBeNull]: () => 'must be empty',
  [ValidationCode.MustBeEmpty]: () => 'must be empty',

  [ValidationCode.Min]: (context) => {
    const limit = operand(context.params, 'min');
    if (limit === null) return context.message;
    switch (operand(context.params, 'unit')) {
      case ValidationUnit.Characters:
        return `must be at least ${characters(limit)}`;
      case ValidationUnit.Items:
        return `must have at least ${items(limit)}`;
      case ValidationUnit.Instant:
        return `must be on or after ${limit}`;
      default:
        return `must be at least ${limit}`;
    }
  },
  [ValidationCode.Max]: (context) => {
    const limit = operand(context.params, 'max');
    if (limit === null) return context.message;
    switch (operand(context.params, 'unit')) {
      case ValidationUnit.Characters:
        return `must be at most ${characters(limit)}`;
      case ValidationUnit.Items:
        return `must have at most ${items(limit)}`;
      case ValidationUnit.Instant:
        return `must be on or before ${limit}`;
      default:
        return `must be at most ${limit}`;
    }
  },
  [ValidationCode.Length]: (context) => {
    const exact = operand(context.params, 'length');
    if (exact === null) return context.message;
    if (operand(context.params, 'unit') === ValidationUnit.Items) return `must have exactly ${items(exact)}`;
    return `must be exactly ${characters(exact)}`;
  },
  [ValidationCode.Integer]: () => 'must be a whole number',
  [ValidationCode.Precision]: (context) => {
    const scale = operand(context.params, 'scale');
    return scale === null ? context.message : `must have at most ${scale} decimal places`;
  },

  [ValidationCode.GreaterThan]: (context) => {
    const comparison = operand(context.params, 'comparison');
    return comparison === null ? context.message : `must be greater than ${comparison}`;
  },
  [ValidationCode.LessThan]: (context) => {
    const comparison = operand(context.params, 'comparison');
    return comparison === null ? context.message : `must be less than ${comparison}`;
  },
  [ValidationCode.Between]: (context) => {
    const from = operand(context.params, 'from');
    const to = operand(context.params, 'to');
    return from === null || to === null ? context.message : `must be between ${from} and ${to}`;
  },
  [ValidationCode.BetweenExclusive]: (context) => {
    const from = operand(context.params, 'from');
    const to = operand(context.params, 'to');
    return from === null || to === null ? context.message : `must be between ${from} and ${to}, exclusive`;
  },
  [ValidationCode.Equal]: (context) => {
    const comparison = operand(context.params, 'comparison');
    return comparison === null ? context.message : `must equal ${comparison}`;
  },
  [ValidationCode.NotEqual]: (context) => {
    const comparison = operand(context.params, 'comparison');
    return comparison === null ? context.message : `must not equal ${comparison}`;
  },

  [ValidationCode.Literal]: (context) => context.message,
  [ValidationCode.OneOf]: (context) => context.message,
  [ValidationCode.Union]: (context) => context.message,

  [ValidationCode.Pattern]: (context) => context.message,
  [ValidationCode.Email]: () => 'must be a valid email address',
  [ValidationCode.Url]: () => 'must be a valid URL',
  [ValidationCode.Uuid]: () => 'must be a valid UUID',
  [ValidationCode.IsoDate]: () => 'must be a valid ISO date (YYYY-MM-DD)',
  [ValidationCode.CreditCard]: () => 'must be a valid card number',
  [ValidationCode.Phone]: (context) => {
    const dial = operand(context.params, 'dial');
    const length = operand(context.params, 'length');
    if (dial !== null && length !== null) return `must have ${length} digits after ${dial}`;
    const min = operand(context.params, 'min');
    const max = operand(context.params, 'max');
    if (dial !== null && min !== null && max !== null) return `must have ${min} to ${max} digits after ${dial}`;
    return 'must be a valid phone number';
  },

  [ValidationCode.Custom]: (context) => context.message,
  [ValidationCode.Transform]: (context) => context.message,
  [ValidationCode.Internal]: (context) => context.message,
} satisfies Record<ValidationCode, ValidationMessageEntry>);

/** The params of an issue that carries none. */
const EmptyParameters: Readonly<Record<string, unknown>> = Object.freeze({});

/** Drops array indices so one label serves every row: `rules[0].url` to `rules[].url`. */
function toLabelKey(path: string): string {
  return path.replace(/\[\d+\]/g, '[]');
}

/**
 * Builds the resolver of every message a form renders: the caller's catalogue, the defaults, then the source.
 *
 * @param catalogue Entries merged over the defaults.
 * @param labels The labels by form path, prefixed to the rendered fragment.
 */
export function createMessageResolver(
  catalogue?: ValidationMessageCatalogue,
  labels?: Readonly<Record<string, string>>,
): ResolveValidationMessage {
  const table: ValidationMessageCatalogue = catalogue
    ? { ...defaultValidationMessages, ...catalogue }
    : defaultValidationMessages;

  return (issue, path) => {
    const code = issue.code;
    const entry = code !== undefined && Object.hasOwn(table, code) ? table[code] : undefined;
    const labelKey = toLabelKey(path);
    const label =
      labels === undefined
        ? undefined
        : Object.hasOwn(labels, path)
          ? labels[path]
          : Object.hasOwn(labels, labelKey)
            ? labels[labelKey]
            : undefined;
    if (entry === undefined) return issue.message;

    let rendered: string;
    try {
      rendered = entry({
        code: code as string,
        params: issue.params ?? EmptyParameters,
        path,
        label,
        message: issue.message,
      });
    } catch {
      // The caller's entry threw: keep the source's message.
      return issue.message;
    }

    if (typeof rendered !== 'string' || rendered.length === 0) return issue.message;
    return label === undefined || rendered === issue.message ? rendered : `${label} ${rendered}`;
  };
}

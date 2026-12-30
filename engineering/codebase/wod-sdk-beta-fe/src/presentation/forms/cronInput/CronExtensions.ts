import { monthName, weekdayName, type LocaleContextValue } from '../../../foundation/i18n';
import { translateCount } from '../../../foundation/i18n/TranslateCount';

/** @internal Defines one of the five positions: its bounds, its words and the codes its values may be written with. */
interface CronPosition {
  /** The start of its message keys: `minute`, `minuteEvery`, `minuteStep`. */
  readonly unit: string;
  readonly min: number;
  readonly max: number;

  /** The three-letter codes of its values, from the lowest on. */
  readonly codes?: ReadonlyArray<string>;

  /** Names a value in a language; without it a value is its number. */
  readonly nameOf?: (value: number, locale: string) => string;
}

/** @internal Defines one item of a field's comma list: the values from one to another, every `step`-th of them. */
interface CronPart {
  readonly from: number;
  readonly to: number;
  readonly step: number;

  /** Whether the item is written with a star. */
  readonly isAll: boolean;
}

/** @internal The items of one field. */
type CronField = ReadonlyArray<CronPart>;

/** Defines what a cron expression means. */
export interface CronDescription {
  /** When the expression fires, or what is wrong with it; empty for an empty expression. */
  readonly text: string;

  /** Whether the expression can run; an empty one is not malformed. */
  readonly isValid: boolean;
}

/** @internal The days of a week, the number cron takes for Sunday beside 0. */
const SundayAgain = 7;

/** @internal The five positions in order. */
const Positions: ReadonlyArray<CronPosition> = [
  { unit: 'minute', min: 0, max: 59 },
  { unit: 'hour', min: 0, max: 23 },
  { unit: 'day', min: 1, max: 31 },
  {
    unit: 'month',
    min: 1,
    max: 12,
    codes: 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '),
    nameOf: monthName,
  },
  {
    unit: 'weekday',
    min: 0,
    max: SundayAgain,
    codes: 'SUN MON TUE WED THU FRI SAT'.split(' '),
    nameOf: (value, locale) => weekdayName(value === 0 ? SundayAgain : value, locale),
  },
];

const SeparatorRegex = /\s+/;

/** One item of a list: a star or a range that may take a step, or a single value. */
const PartRegex = /^(?:(?:(\*)|(\w+)-(\w+))(?:\/(\d+))?|(\w+))$/;

const NumberRegex = /^\d+$/;

/** Reads a number or a code of a position, or returns `NaN` for one it has no value for. */
function parseValue(raw: string, { min, max, codes }: CronPosition): number {
  const index = codes?.indexOf(raw.toUpperCase()) ?? -1;
  const value = NumberRegex.test(raw) ? Number(raw) : index < 0 ? Number.NaN : min + index;
  return value >= min && value <= max ? value : Number.NaN;
}

/** Reads one item of a list, or returns `null` for one that is malformed or out of bounds. */
function parsePart(raw: string, position: CronPosition): CronPart | null {
  const match = PartRegex.exec(raw);
  if (!match) return null;
  const [, star, first, last, every, single] = match;

  const step = every === undefined ? 1 : Number(every);
  const from = star ? position.min : parseValue((first ?? single)!, position);
  const to = star ? position.max : parseValue((last ?? single)!, position);
  const isKnown = from <= to && step >= 1 && step <= position.max;
  return isKnown ? { from, to, step, isAll: Boolean(star) } : null;
}

/** Reads one field, or returns `null` for one that is malformed. */
function parseField(raw: string, position: CronPosition): CronField | null {
  const parts = raw.split(',').map((part) => parsePart(part, position));
  return parts.every((part) => part !== null) ? parts : null;
}

/** Checks whether a field lets every value through. */
function isEvery(field: CronField): boolean {
  return field.some((part) => part.isAll && part.step === 1);
}

/** Returns the step of a field that is nothing but a stepped star, else `undefined`. */
function starStepOf(field: CronField): number | undefined {
  return field.length === 1 && field[0]!.isAll ? field[0]!.step : undefined;
}

/** Returns the value of a field that holds one, else `undefined`. */
function singleOf(field: CronField): number | undefined {
  const [part] = field;
  return field.length === 1 && part!.from === part!.to ? part!.from : undefined;
}

/** Writes the fields of an expression as words of one language. */
function wordsIn(locale: LocaleContextValue) {
  const language = locale.locale.value;
  const say = (key: string, values: Record<string, string | number>, text: string): string =>
    locale.t(`CronInput.${key}`, values, text);

  /** Names a repeat: `every minute`, `every 15 minutes`. */
  const repeat = (unit: string, step: number): string =>
    step === 1
      ? say(`${unit}Every`, {}, `every ${unit}`)
      : translateCount(
          locale,
          step,
          { count: step },
          {
            one: [`CronInput.${unit}StepOne`, `every {count} ${unit}`],
            many: [`CronInput.${unit}Step`, `every {count} ${unit}s`],
          },
        );

  const part = ({ from, to, step, isAll }: CronPart, { unit, nameOf }: CronPosition): string => {
    if (isAll) return repeat(unit, step);
    const [first, last] = [from, to].map((value) => nameOf?.(value, language) ?? String(value)) as [string, string];
    if (from === to) return first;
    if (step === 1) return say('range', { from: first, to: last }, '{from} through {to}');
    return say('rangeStep', { every: repeat(unit, step), from: first, to: last }, '{every} from {from} through {to}');
  };

  const field = (parts: CronField, position: CronPosition): string =>
    isEvery(parts) ? repeat(position.unit, 1) : parts.map((item) => part(item, position)).join(', ');

  return {
    say,
    repeat,
    field,

    /** Writes a field with the name of its position: `hour: 9 through 17`. */
    labelled: (parts: CronField, position: CronPosition): string =>
      say(position.unit, { value: field(parts, position) }, `${position.unit}: {value}`),

    /** Starts a phrase with a capital. */
    sentence: (phrase: string): string => phrase.charAt(0).toLocaleUpperCase(language) + phrase.slice(1),
  };
}

/** Writes a sentence for the shapes people schedule most, or returns `null` for any other. */
function describeCommon(fields: ReadonlyArray<CronField>, words: ReturnType<typeof wordsIn>): string | null {
  const [minutes, hours, days, months, weekdays] = fields as [CronField, CronField, CronField, CronField, CronField];
  if (!isEvery(days) || !isEvery(months)) return null;

  const minute = singleOf(minutes);
  if (isEvery(weekdays)) {
    const minuteStep = starStepOf(minutes);
    if (minuteStep !== undefined && isEvery(hours)) return words.repeat('minute', minuteStep);
    const hourStep = starStepOf(hours);
    if (minute === 0 && hourStep !== undefined) return words.repeat('hour', hourStep);
  }

  const hour = singleOf(hours);
  if (minute === undefined || hour === undefined) return null;
  const time = [hour, minute].map((value) => String(value).padStart(2, '0')).join(':');
  if (isEvery(weekdays)) return words.say('dailyAt', { time }, 'every day at {time}');
  if (weekdays.some((part) => part.step > 1)) return null;
  return words.say('weeklyAt', { time, days: words.field(weekdays, Positions[4]!) }, 'at {time} on {days}');
}

/** Lists what each narrowed field says, and always the minute: `*` there runs 60 times an hour. */
function describeFields(fields: ReadonlyArray<CronField>, words: ReturnType<typeof wordsIn>): string {
  const said = fields.map((field, index) => {
    if (!isEvery(field)) return words.labelled(field, Positions[index]!);
    return index === 0 ? words.repeat('minute', 1) : null;
  });

  // Cron runs on a day that either of the two narrows to, unless one of them starts from a star.
  const [day, weekday] = [said[2], said[4]];
  if (day && weekday && !fields[2]![0]!.isAll && !fields[4]![0]!.isAll) {
    said[4] = words.say('either', { day, weekday }, '{day} or {weekday}');
    said[2] = null;
  }
  return said.filter((text) => text !== null).join(' · ');
}

/** Extends the five-field cron expression with what it means in words. */
export const CronExtensions = {
  /** Says in the locale's language when an expression fires, or what is wrong with it. */
  describe(expression: string, locale: LocaleContextValue): CronDescription {
    const words = wordsIn(locale);
    const trimmed = expression.trim();
    if (trimmed === '') return { text: '', isValid: true };

    const parts = trimmed.split(SeparatorRegex);
    if (parts.length !== Positions.length) {
      const text = 'Cron expressions must have 5 fields (min hour dom month dow).';
      return { text: words.say('fieldCount', {}, text), isValid: false };
    }

    const fields = parts.map((part, index) => parseField(part, Positions[index]!));
    if (!fields.every((field) => field !== null)) {
      return { text: words.say('invalid', {}, 'Invalid cron expression.'), isValid: false };
    }

    const common = describeCommon(fields, words);
    return { text: common === null ? describeFields(fields, words) : words.sentence(common), isValid: true };
  },
} as const;

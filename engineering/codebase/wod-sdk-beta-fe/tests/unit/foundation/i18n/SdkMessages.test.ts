import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as i18n from '@src/foundation/i18n';
import { RussianSdkMessages } from '@src/foundation/i18n/messages/RussianSdkMessages';
import { UzbekSdkMessages } from '@src/foundation/i18n/messages/UzbekSdkMessages';

/* The tables are held to the source both ways: a dead key would hide a rename, a missing one shows English. */

const Root = fileURLToPath(new URL('../../../../src/', import.meta.url));

/** A `t(` call, as `t(…)` or `locale.t(…)`. */
const TranslateCall = /(?<![\w$])t\(/g;
/** A `translateCount(` call, whose fourth argument names the message of one and of many. */
const CountCall = /(?<![\w$])translateCount\(/g;
/** A `useLocaleDefaults` call up to its table of fallbacks, its namespace captured. */
const DefaultsCall = /useLocaleDefaults\([\s\S]*?,\s*'([A-Z]\w*)',\s*\{/g;
/** A quoted message key. */
const QuotedKey = /['"`]([A-Z]\w*\.\w+)['"`](?!\s*\+)/g;
/** The fixed start of a key built at run time, as a template or a sum. */
const BuiltKey = /`([A-Z]\w*\.\w*)\$\{|'([A-Z]\w*\.\w*)'\s*\+/g;
/** The same start in a template already taken out of its backticks. */
const BuiltStart = /^([A-Z]\w*\.\w*)\$\{/;
/** A quoted string, to skip the braces and commas inside one. */
const Quoted = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
/** A member of an object literal and its text. */
const Member = /^(?:\/\*[\s\S]*?\*\/\s*|\/\/.*\s*)*(\w+)\s*:\s*([\s\S]+)$/;

/** The top-level parts between `start` and the bracket that closes it. */
function partsFrom(code: string, start: number): Array<string> {
  // Strings are blanked at their own length, so a bracket inside one counts for nothing.
  const bare = code.slice(start).replace(Quoted, (text) => '_'.repeat(text.length));
  const parts: Array<string> = [];
  let depth = 0;
  let from = 0;
  let end = 0;
  for (; end < bare.length; end += 1) {
    const character = bare[end]!;
    if ('([{'.includes(character)) depth += 1;
    else if (')]}'.includes(character)) {
      if (depth === 0) break;
      depth -= 1;
    } else if (character === ',' && depth === 0) {
      parts.push(code.slice(start + from, start + end).trim());
      from = end + 1;
    }
  }
  parts.push(code.slice(start + from, start + end).trim());
  return parts.filter((part) => part !== '');
}

/** The strings an English fallback can be, one behind a constant of the same file included. */
function textsOf(expression: string, code: string): Array<string> {
  const constant = /^\w+$/.test(expression) ? new RegExp(`const ${expression}\\b[^=]*=\\s*([^;]+);`).exec(code) : null;
  return ((constant?.[1] ?? expression).match(Quoted) ?? []).map((text) => text.slice(1, -1));
}

/** A counted message as a call names it: the key and the English text of one and of many. */
function countedOf(code: string, start: number): Array<Array<string>> {
  const forms = partsFrom(code, start)[3] ?? '';
  return partsFrom(forms, 1).map((form) => textsOf(Member.exec(form)?.[2] ?? '', code));
}

function sources(directory: string): Array<string> {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(vue|ts)$/.test(entry.name) ? [path] : [];
  });
}

/** The English texts of each key, by the key. */
const asked = new Map<string, Set<string>>();
const built = new Set<string>();
/** The keys of each counted message: of one, of many and of a few. */
const counted: Array<ReadonlyArray<string>> = [];

function ask(key: string, text: string | undefined): void {
  const texts = asked.get(key) ?? new Set();
  if (text !== undefined) texts.add(text);
  asked.set(key, texts);
}

for (const path of sources(Root)) {
  const code = readFileSync(path, 'utf8');
  for (const call of code.matchAll(TranslateCall)) {
    const [keys = '', , fallback = ''] = partsFrom(code, call.index + call[0].length);
    const texts = textsOf(fallback, code);
    [...keys.matchAll(QuotedKey)].forEach(([, key], index) => ask(key!, texts[index]));
    for (const [, template, sum] of keys.matchAll(BuiltKey)) built.add((template ?? sum)!);
  }
  for (const call of code.matchAll(CountCall)) {
    const [one = [], many = []] = countedOf(code, call.index + call[0].length);
    const [oneKey, oneText] = one;
    const [manyKey, manyText] = many;
    if (!oneKey || !manyKey) continue;
    // A key built at run time is read from its table below, as that of a `t(` call is.
    const starts = [oneKey, manyKey].flatMap((key) => BuiltStart.exec(key)?.[1] ?? []);
    for (const start of starts) built.add(start);
    if (starts.length > 0) continue;
    counted.push([oneKey, manyKey, `${manyKey}Few`]);
    ask(oneKey, oneText);
    ask(manyKey, manyText);
    ask(`${manyKey}Few`, manyText);
  }
  for (const call of code.matchAll(DefaultsCall))
    for (const part of partsFrom(code, call.index + call[0].length)) {
      const [, member, text] = Member.exec(part) ?? [];
      if (member) ask(`${call[1]}.${member}`, textsOf(text!, code)[0]);
    }
}

/** The pairs a pattern captures in a file of the forms: the end of a key, then its English text. */
function pairs(file: string, pattern: RegExp): Array<[string, string]> {
  const code = readFileSync(join(Root, 'presentation', file), 'utf8');
  return [...code.matchAll(pattern)].map((match) => [match[1]!, match[2] ?? '']);
}

/** The values of a const enum, or the first captures of a pattern, as ends of keys. */
const ends = (file: string, pattern = /^ {2}[A-Z]\w*: '(\w+)',$/gm) =>
  pairs(file, pattern).map(([end]): [string, string] => [end, '']);

const ImageEditorFolder = join(Root, 'presentation/forms/imageEditor');
const cronUnits = ends('forms/cronInput/CronExtensions.ts', /unit: '(\w+)'/g).map(([unit]) => unit);

/** The members behind each key built at run time, read from the tables the source builds them from. */
const BuiltKeys: Readonly<Record<string, ReadonlyArray<readonly [end: string, text: string]>>> = {
  'AddressPostalCode.': ends('forms/addressEditor/AddressFormats.ts', /^ {2}([A-Z]{2}): \{ regionLabel/gm),
  'AddressRegion.': ends('forms/addressEditor/AddressFormats.ts', /^ {2}([A-Z]{2}): \{ regionLabel/gm),
  'CategoryNav.': [['recent', ''], ...ends('../domain/emoji/EmojiCategory.ts')],
  'ChatBubbleCard.': pairs(
    'display/chatBubbleCard/ChatBubbleCard.variants.ts',
    /export const ChatStatus = \{([^}]+)\}/g,
  )
    .flatMap(([body]) => [...body.matchAll(/'(\w+)'/g)])
    .map(([, status]) => [status!, '']),
  'CronInput.': [
    ...cronUnits.flatMap((unit): Array<[string, string]> => [
      [unit, '{value}'],
      [`${unit}Every`, ''],
      [`${unit}Step`, '{count}'],
      [`${unit}StepOne`, '{count}'],
      [`${unit}StepFew`, '{count}'],
    ]),
    ...pairs('forms/cronInput/CronExtensions.ts', /say\('(\w+)', \{.*\}, (?:'([^']*)'|text)\)/g),
  ],
  'EmojiSizePicker.': ends('forms/emojiSizePicker/EmojiSizePicker.variants.ts', /\[Size\.(\w+)\]: \{ label/g).map(
    ([size]) => [size.toLowerCase(), ''],
  ),
  'EventCalendarViewer.': pairs(
    'display/eventCalendarViewer/EventCalendarViewerTypes.ts',
    /export const EventCalendarViewerView = \{([^}]+)\}/g,
  )
    .flatMap(([body]) => [...body.matchAll(/'(\w+)'/g)])
    .map(([, view]) => [view!, '']),
  'ImageEditor.': sources(ImageEditorFolder).flatMap((path) =>
    pairs(
      path.slice(join(Root, 'presentation/').length),
      /(?:\blabel\(\s*|key: |: \[)'(\w+)',\s*(?:text: )?'([^']+)'/g,
    ),
  ),
  'JsonEditor.': ends('forms/jsonEditor/JsonEditorMode.ts'),
  'MarkdownEditor.': [
    ...ends('forms/markdownEditor/MarkdownEditorView.ts'),
    ...pairs('forms/markdownEditor/MarkdownExtensions.ts', /key: '(\w+)', label: '([^']+)'/g),
  ],
  'NodeEditor.': pairs('forms/nodeEditor/NodeEditor.vue', /^ {2}(\w+): '([^']+)',$/gm),
  'PasswordStrengthCallout.score': ['0', '1', '2', '3', '4'].map((score) => [score, '']),
  'PresenceIndicator.': ends('feedback/presenceIndicator/PresenceStatus.ts'),
  'RecurrenceEditor.': pairs('forms/recurrenceEditor/RecurrenceEditor.vue', /one: '(\w+)', many: '(\w+)'/g).flatMap(
    ([one, many]): Array<[string, string]> => [
      [one, ''],
      [many, ''],
      [`${many}Few`, ''],
    ],
  ),
};
for (const [start, members] of Object.entries(BuiltKeys)) for (const [end, text] of members) ask(start + end, text);

/* The counted messages among them join the ones a call names outright. */
for (const unit of cronUnits)
  counted.push([`CronInput.${unit}StepOne`, `CronInput.${unit}Step`, `CronInput.${unit}StepFew`]);
for (const [one, many] of pairs('forms/recurrenceEditor/RecurrenceEditor.vue', /one: '(\w+)', many: '(\w+)'/g))
  counted.push([`RecurrenceEditor.${one}`, `RecurrenceEditor.${many}`, `RecurrenceEditor.${many}Few`]);

/** The keys of an address in a country whose format is the default one: the source takes any country's code. */
const CountryKey = /^Address(?:Region|PostalCode)\.[A-Z]{2}$/;

/** The key prefixes that name no file: the words of `AddressEditor` per country, the code closing the key. */
const CountryPrefixes: ReadonlyArray<string> = ['AddressPostalCode', 'AddressRegion'];

/** The names a component or a module of the source goes by. */
const fileNames = new Set(sources(Root).map((path) => basename(path, extname(path))));

/** The `{values}` a message carries. */
const slots = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

const Tables: ReadonlyArray<readonly [language: string, table: Readonly<Record<string, string>>]> = [
  ['Russian', RussianSdkMessages],
  ['Uzbek', UzbekSdkMessages],
];

describe('the words of the SDK components', () => {
  it('reads the keys the source asks for, however they are written', () => {
    for (const key of ['DataRegion.retry', 'AudioPlayer.pause', 'SelectPicker.clearLabel', 'AccountMenu.signOutLabel'])
      expect([...asked.keys()], key).toContain(key);
  });

  it('reads the members of every key built at run time', () => {
    expect(Object.keys(BuiltKeys).sort()).toEqual([...built].sort());
    for (const [start, members] of Object.entries(BuiltKeys)) expect(members.length, start).toBeGreaterThan(1);
  });

  it('reads an English text for every key', () => {
    expect([...asked].filter(([, texts]) => texts.size === 0).map(([key]) => key)).toEqual([]);
  });

  it.each(Tables)('translates every key the source asks for into %s', (_language, table) => {
    expect([...asked.keys()].filter((key) => !table[key]?.trim()).sort()).toEqual([]);
  });

  it.each(Tables)('has no %s word the source no longer asks for', (_language, table) => {
    expect(Object.keys(table).filter((key) => !asked.has(key) && !CountryKey.test(key))).toEqual([]);
  });

  it.each(Tables)('carries the values of the English text in %s', (_language, table) => {
    const differing = [...asked].filter(([key, texts]) =>
      [...texts].some((text) => key in table && slots(table[key]!).join() !== slots(text).join()),
    );
    expect(differing.map(([key]) => key)).toEqual([]);
  });

  it('names every key after a component or a module of the source', () => {
    const prefixes = new Set([...asked.keys()].map((key) => key.slice(0, key.indexOf('.'))));
    expect([...prefixes].filter((name) => !fileNames.has(name) && !CountryPrefixes.includes(name))).toEqual([]);
  });

  it('writes every form of a counted message alike in Uzbek, whose noun stays as it is', () => {
    expect(counted.length).toBeGreaterThan(5);
    const table: Readonly<Record<string, string>> = UzbekSdkMessages;
    const differing = counted.filter((keys) => new Set(keys.map((key) => table[key])).size > 1);
    expect(differing.map(([one]) => one)).toEqual([]);
  });

  it('leaves both tables out of the i18n entry, so a reader loads one language', () => {
    expect(Object.keys(i18n).filter((name) => name.endsWith('SdkMessages'))).toEqual([]);
  });

  it('lists the same keys in both languages, in one order', () => {
    expect(Object.keys(UzbekSdkMessages)).toEqual(Object.keys(RussianSdkMessages));
    expect(Object.keys(RussianSdkMessages)).toEqual(Object.keys(RussianSdkMessages).sort());
  });
});

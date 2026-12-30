import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * Mechanical rename sweeps (`open` → `isOpen`, `Code` → `CodeText`, `Select` → `SelectPicker`) have reached text
 * they were never meant to touch: state selectors that no element ever matches, and labels a reader sees or hears.
 * These patterns only ever come from that accident. A `t()` fallback is read wherever no message table has the key,
 * so it is held to more: no component's name as a word, and no two words glued together.
 */

const Root = fileURLToPath(new URL('../../../../src/', import.meta.url));

const Damage: ReadonlyArray<[string, RegExp]> = [
  // A state value is a DOM attribute value (`open`, `checked`), never a prop name.
  ['is-prefixed state selector', /(?:data|aria)-\[[a-z-]+=is[A-Z]\w*\]/u],
  ['doubled is-prefix', /\bis-is[A-Z]|\bisIs[A-Z]/u],
  // Component names inside quoted human text.
  [
    'component name in a label',
    /'(?:[^'\n]*\s)?(?:SelectPicker|InlineLayout|CodeText|QuoteText|LinkItem|ListGroup|StackLayout)\s[a-z][^'\n]*'|(?:label|title|placeholder): '(?:LinkItem|ListGroup)'/u,
  ],
];

/** A `t(` call, as `t(…)` or `locale.t(…)`. */
const TranslateCall = /(?<![\w$])t\(/g;
/** A `useLocaleDefaults` call up to its table of fallbacks. */
const DefaultsCall = /useLocaleDefaults\([\s\S]*?,\s*'\w+',\s*\{/g;
/** A quoted string. */
const Quoted = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
/** A `{value}` of a message, or an interpolation of a template literal. */
const Placeholder = /\$?\{[^}]*\}/g;
/** Two capitalised words written as one. */
const GluedWords = /\b[A-Z][a-z]+(?:[A-Z][a-z]+)+\b/u;

function sources(directory: string): Array<string> {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(vue|ts)$/u.test(entry.name) ? [path] : [];
  });
}

/** The arguments of the bracket that opens just before `start`, split at its own commas. */
function argumentsAt(code: string, start: number): Array<string> {
  // Strings are blanked at their own length, so a bracket or a comma inside one counts for nothing.
  const bare = code.slice(start).replace(Quoted, (text) => '_'.repeat(text.length));
  const found: Array<string> = [];
  let depth = 0;
  let from = 0;
  for (let end = 0; end < bare.length; end += 1) {
    const character = bare[end]!;
    if ('([{'.includes(character)) depth += 1;
    else if (')]}'.includes(character)) {
      if (depth === 0) return [...found, code.slice(start + from, start + end)];
      depth -= 1;
    } else if (character === ',' && depth === 0) {
      found.push(code.slice(start + from, start + end));
      from = end + 1;
    }
  }
  return found;
}

/** Every text written as a fallback: the third argument of `t()` and the tables of `useLocaleDefaults`. */
function fallbackTexts(code: string): Array<string> {
  const written = [
    ...[...code.matchAll(TranslateCall)].map((call) => argumentsAt(code, call.index + call[0].length)[2] ?? ''),
    ...[...code.matchAll(DefaultsCall)].flatMap((call) => argumentsAt(code, call.index + call[0].length)),
  ];
  return written.flatMap((argument) => (argument.match(Quoted) ?? []).map((text) => text.slice(1, -1)));
}

/** The names of more than one word, which no sentence carries by chance. */
const ComponentName = new RegExp(
  `\\b(?:${sources(Root)
    .filter((path) => path.endsWith('.vue'))
    .map((path) => basename(path, '.vue'))
    .filter((name) => /^[A-Z][a-z0-9]+[A-Z]/u.test(name))
    .join('|')})\\b`,
  'u',
);

function damagedFallbacks(code: string): Array<string> {
  return fallbackTexts(code).filter((text) => {
    const words = text.replace(Placeholder, ' ');
    return ComponentName.test(words) || GluedWords.test(words);
  });
}

describe('rename sweeps', () => {
  it('left no damage in selectors or reader-facing text', () => {
    const findings = sources(Root).flatMap((path) => {
      const lines = readFileSync(path, 'utf8').split('\n');
      return lines.flatMap((line, index) =>
        Damage.filter(([, pattern]) => pattern.test(line)).map(
          ([kind]) => `${relative(Root, path)}:${index + 1} ${kind}: ${line.trim()}`,
        ),
      );
    });
    expect(findings).toEqual([]);
  });

  it('left no component name and no glued words in a fallback text', () => {
    const findings = sources(Root).flatMap((path) =>
      damagedFallbacks(readFileSync(path, 'utf8')).map((text) => `${relative(Root, path)}: '${text}'`),
    );
    expect(findings).toEqual([]);
  });

  it('reads a fallback however it is written', () => {
    const sample = [
      `:aria-label="locale.t('WizardFormSteps.steps', undefined, 'WizardForm steps')"`,
      `locale.t('Picker.all', { count }, isOpen ? 'SelectPicker all' : 'All {itemCount}')`,
      `useLocaleDefaults(props, 'Editor', { label: 'The CodeEditor', hint: 'Press Escape, then Tab' });`,
      `locale.t('Field.' + key, undefined, 'ReadOnly field')`,
    ].join('\n');
    expect(damagedFallbacks(sample)).toEqual([
      'WizardForm steps',
      'SelectPicker all',
      'ReadOnly field',
      'The CodeEditor',
    ]);
  });
});

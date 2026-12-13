import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageEntries } from '../apps/lib-source-alias.mjs';

// The tsconfig `paths` that resolve `@wod-sdk-beta/fe/*` to source are generated from `package.json#exports`, one exact
// entry per JavaScript export (a wildcard cannot follow a kebab subpath to its camelCase folder or reach `router`).
// Only the text of the `"paths": { ... }` block is replaced: comments and every other option stay byte-identical, and
// so does the line ending. A comment inside the block is lost; put it above the key. Entries are relative to the
// tsconfig's own folder (each sets `baseUrl: "."`) and sorted by specifier, so a diff shows only the export that moved.
//
//   node scripts/sync-tsconfig-paths.mjs            rewrite the three files
//   node scripts/sync-tsconfig-paths.mjs --check    exit 1, naming the first file that differs, writing nothing
//
// `--root <dir>` runs the same on another package root (the tests use a temp one). `pnpm typecheck` runs `--check`.

/** The files that hold a generated block; `srcAlias` also keeps `@src/*`, the alias tests use to reach source. */
export const tsconfigTargets = [
  { file: 'tsconfig.typecheck.json', srcAlias: true },
  { file: 'apps/playground/tsconfig.json', srcAlias: false },
  { file: 'apps/atlas/tsconfig.json', srcAlias: false },
];

const isSpace = (char) => char === ' ' || char === '\t' || char === '\n' || char === '\r';

/** Index after the whitespace and comments that start at `from`. */
function skipTrivia(text, from) {
  let i = from;
  for (;;) {
    while (i < text.length && isSpace(text[i])) i++;
    if (text.startsWith('//', i)) {
      const end = text.indexOf('\n', i);
      i = end < 0 ? text.length : end + 1;
    } else if (text.startsWith('/*', i)) {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) throw new Error('unterminated block comment');
      i = end + 2;
    } else return i;
  }
}

/** Index after the string literal whose opening quote is at `from`. */
function endOfString(text, from) {
  for (let i = from + 1; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '"') return i + 1;
  }
  throw new Error('unterminated string');
}

/** Index of the `}` that closes the `{` at `open`. */
function matchingBrace(text, open) {
  let depth = 0;
  for (let i = open; i < text.length;) {
    const char = text[i];
    if (char === '"') i = endOfString(text, i);
    else if (char === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) i = skipTrivia(text, i);
    else {
      if (char === '{') depth++;
      if (char === '}' && --depth === 0) return i;
      i++;
    }
  }
  throw new Error('unbalanced braces');
}

/** Every `"paths": { ... }` property in JSONC text: `key` is the opening quote, `open`/`close` the braces. */
function findPathsBlocks(text) {
  const blocks = [];
  for (let i = 0; i < text.length;) {
    const char = text[i];
    if (char === '"') {
      const end = endOfString(text, i);
      if (text.slice(i + 1, end - 1) === 'paths') {
        const colon = skipTrivia(text, end);
        const open = text[colon] === ':' ? skipTrivia(text, colon + 1) : -1;
        if (text[open] === '{') blocks.push({ key: i, open, close: matchingBrace(text, open) });
      }
      i = end;
    } else if (char === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) i = skipTrivia(text, i);
    else i++;
  }
  return blocks;
}

/** The `paths` entries a tsconfig needs, as `[specifier, target]` pairs relative to the tsconfig's folder. */
function generatedEntries(libRoot, { file, srcAlias }) {
  const folder = path.dirname(path.resolve(libRoot, file));
  const relative = (target) => path.relative(folder, path.resolve(libRoot, target)).split(path.sep).join('/');
  const entries = packageEntries(libRoot).map(({ specifier, source }) => [specifier, relative(source)]);
  if (srcAlias) entries.push(['@src/*', `${relative('src')}/*`]);
  return entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/** `text` with the text of its one `"paths"` block replaced by `entries`. */
function withPaths(text, entries, file) {
  const blocks = findPathsBlocks(text);
  if (blocks.length !== 1) throw new Error(`${file}: expected one "paths" block, found ${blocks.length}`);
  const { key, open, close } = blocks[0];
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const indent = /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', key) + 1))[0];
  const lines = entries.map(
    ([specifier, target]) => `${indent}  ${JSON.stringify(specifier)}: [${JSON.stringify(target)}]`,
  );
  return `${text.slice(0, open)}{${eol}${lines.join(`,${eol}`)}${eol}${indent}}${text.slice(close + 1)}`;
}

/**
 * Brings the `paths` block of every target in line with the exports; with `check` it only reports.
 * @param {string} libRoot absolute package root
 * @param {{check?: boolean}} [options]
 * @returns {string[]} the files that differed: all of them when writing, only the first when checking
 */
export function syncTsconfigPaths(libRoot, { check = false } = {}) {
  const drifted = [];
  for (const target of tsconfigTargets) {
    const file = path.resolve(libRoot, target.file);
    if (!existsSync(file)) throw new Error(`${target.file} does not exist`);
    const text = readFileSync(file, 'utf8');
    const next = withPaths(text, generatedEntries(libRoot, target), target.file);
    if (next === text) continue;
    drifted.push(target.file);
    if (check) break;
    writeFileSync(file, next);
  }
  return drifted;
}

/** True when this module is the script node was started with, also through a symlinked path. */
function isMainModule(moduleUrl) {
  if (!process.argv[1]) return false;
  return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(process.argv[1]);
}

if (isMainModule(import.meta.url)) {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const rootAt = args.indexOf('--root');
  const rootValue = args[rootAt + 1];
  if (rootAt >= 0 && (rootValue === undefined || rootValue.startsWith('--'))) {
    console.error(
      'sync-tsconfig-paths: --root needs a directory. Usage: sync-tsconfig-paths.mjs [--check] [--root <dir>]',
    );
    process.exit(1);
  }
  const libRoot = rootAt < 0 ? fileURLToPath(new URL('..', import.meta.url)) : path.resolve(rootValue);
  try {
    const drifted = syncTsconfigPaths(libRoot, { check });
    if (check && drifted.length > 0) {
      console.error(
        `sync-tsconfig-paths: ${drifted[0]} is out of date with package.json#exports. ` +
          'Run `node scripts/sync-tsconfig-paths.mjs` and commit the result.',
      );
      process.exit(1);
    }
    console.log(
      drifted.length > 0
        ? `sync-tsconfig-paths: rewrote ${drifted.join(', ')}.`
        : `sync-tsconfig-paths: ${tsconfigTargets.length} tsconfigs match package.json#exports.`,
    );
  } catch (error) {
    console.error(`sync-tsconfig-paths: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}

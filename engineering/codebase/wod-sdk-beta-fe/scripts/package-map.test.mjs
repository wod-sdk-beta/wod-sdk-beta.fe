import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

// One exports map: `package.json#exports` owns the public entries, and everything that needs them (the tsconfig paths,
// the aliases, the build entries, the stylesheet copies) derives them. These tests read the real package for the
// first group and a temp package for the generators; a generator is imported per test so a missing one fails there.

const libRoot = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(libRoot, 'package.json'), 'utf8'));
const tsconfigFiles = ['tsconfig.typecheck.json', 'apps/playground/tsconfig.json', 'apps/atlas/tsconfig.json'];

const temps = [];
after(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

/** The JS exports, derived on purpose without the code under test: the oracle must not share its bugs. */
function jsExports(pkg = manifest) {
  return Object.entries(pkg.exports).flatMap(([key, target]) => {
    if (typeof target !== 'object' || !target.import?.endsWith('.js')) return [];
    return [
      {
        specifier: pkg.name + (key === '.' ? '' : key.slice(1)),
        source: target.import.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '.ts'),
      },
    ];
  });
}

/** `compilerOptions.paths` of a tsconfig that may hold comments, with the directory its entries resolve from. */
function readPaths(root, file) {
  const parsed = ts.parseConfigFileTextToJson(file, readFileSync(path.join(root, file), 'utf8'));
  assert.equal(parsed.error, undefined, `${file} parses`);
  return { paths: parsed.config.compilerOptions?.paths ?? {}, dir: path.dirname(path.join(root, file)) };
}

/** TypeScript's `paths` matching: an exact key wins, else the wildcard with the longest prefix. */
function resolveThroughPaths(paths, specifier) {
  if (Object.hasOwn(paths, specifier)) return paths[specifier];
  let best;
  for (const [pattern, targets] of Object.entries(paths)) {
    const star = pattern.indexOf('*');
    if (star < 0) continue;
    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    const fits = specifier.length >= prefix.length + suffix.length;
    if (!fits || !specifier.startsWith(prefix) || !specifier.endsWith(suffix)) continue;
    if (best && best.prefix.length >= prefix.length) continue;
    best = { prefix, targets, captured: specifier.slice(prefix.length, specifier.length - suffix.length) };
  }
  return best?.targets.map((target) => target.replace('*', best.captured));
}

function tempRoot() {
  const dir = mkdtempSync(path.join(tmpdir(), 'package-map-'));
  temps.push(dir);
  return dir;
}

function write(root, file, text = '') {
  const target = path.join(root, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
}

/** A small package: two JS exports (one kebab subpath over a camelCase folder) and the stylesheet exports. */
function makePackage(root, { styles = {}, withSources = true } = {}) {
  const js = (output) => ({
    types: `./dist/${output}.d.ts`,
    import: `./dist/${output}.js`,
    default: `./dist/${output}.js`,
  });
  write(
    root,
    'package.json',
    JSON.stringify({
      name: '@scope/pkg',
      exports: {
        '.': js('index'),
        './foo/bar-baz': js('foo/barBaz/index'),
        './themes.css': './dist/themes.css',
        './themes.json': './dist/themes.json',
        './package.json': './package.json',
        ...styles,
      },
    }),
  );
  if (!withSources) return;
  write(root, 'src/index.ts', 'export {};\n');
  write(root, 'src/foo/barBaz/index.ts', 'export {};\n');
}

const tsconfigText = (block, eol = '\n') =>
  [
    '{',
    '  // leading comment: kept',
    '  "extends": "./tsconfig.json", /* inline comment: kept */',
    '  "compilerOptions": {',
    '    "strict": true,',
    '    // comment above paths: kept',
    '    "baseUrl": ".",',
    `    "paths": ${block},`,
    '    "types": ["node"] // trailing comment: kept',
    '  },',
    '  "include": ["src/**/*.ts"]',
    '}',
    '',
  ].join(eol);

const staleBlock = '{\n      "stale": ["nowhere.ts"]\n    }';

function makeTsconfigs(root, block = staleBlock, eol = '\n') {
  for (const file of tsconfigFiles) write(root, file, tsconfigText(block, eol));
}

const syncScript = path.join(libRoot, 'scripts/sync-tsconfig-paths.mjs');
const runSync = (root, ...args) =>
  spawnSync(process.execPath, [syncScript, ...args, '--root', root], { encoding: 'utf8' });

test('every JS export has an exact path in each tsconfig', () => {
  const missing = {};
  for (const file of tsconfigFiles) {
    const { paths } = readPaths(libRoot, file);
    const lacking = jsExports().filter(({ specifier }) => !Object.hasOwn(paths, specifier));
    if (lacking.length > 0) missing[file] = lacking.map(({ specifier }) => specifier);
  }
  assert.deepEqual(missing, {});
});

test('no tsconfig path is a wildcard or names a removed export', () => {
  const stray = {};
  const specifiers = new Set(jsExports().map(({ specifier }) => specifier));
  for (const file of tsconfigFiles) {
    const { paths } = readPaths(libRoot, file);
    const extra = Object.keys(paths).filter((key) => key !== '@src/*' && !specifiers.has(key));
    if (extra.length > 0) stray[file] = extra;
  }
  assert.deepEqual(stray, {});
});

test('no tsconfig path resolves to a missing file', () => {
  const broken = [];
  for (const file of tsconfigFiles) {
    const { paths, dir } = readPaths(libRoot, file);
    for (const { specifier, source } of jsExports()) {
      const targets = resolveThroughPaths(paths, specifier);
      if (!targets) continue; // an export with no path at all is the first test's failure
      const files = targets.map((target) => path.resolve(dir, target));
      const expected = path.resolve(libRoot, source);
      if (!files.includes(expected) || !existsSync(expected)) {
        broken.push(`${file}: ${specifier} -> ${targets.join(', ')} (expected ${source})`);
      }
    }
  }
  assert.deepEqual(broken, []);
});

test('packageEntries lists one entry per JS export and throws on a missing source', async () => {
  const { packageEntries } = await import(pathToFileURL(path.join(libRoot, 'apps/lib-source-alias.mjs')).href);
  assert.equal(typeof packageEntries, 'function', 'apps/lib-source-alias.mjs exports packageEntries');
  const root = tempRoot();
  makePackage(root);
  assert.deepEqual(packageEntries(root), [
    { key: '.', specifier: '@scope/pkg', source: 'src/index.ts' },
    { key: './foo/bar-baz', specifier: '@scope/pkg/foo/bar-baz', source: 'src/foo/barBaz/index.ts' },
  ]);
  rmSync(path.join(root, 'src/foo/barBaz/index.ts'));
  assert.throws(() => packageEntries(root), /no source: \.\/foo\/bar-baz -> src\/foo\/barBaz\/index\.ts/);
  const real = packageEntries(libRoot);
  assert.deepEqual(
    real.map(({ specifier }) => specifier).sort(),
    jsExports()
      .map(({ specifier }) => specifier)
      .sort(),
  );
});

test('--check fails on drift and names the file', () => {
  const root = tempRoot();
  makePackage(root);
  makeTsconfigs(root);

  const written = runSync(root);
  assert.equal(written.status, 0, `the sync writes the three files: ${written.stderr}`);
  assert.equal(runSync(root, '--check').status, 0, 'a fresh sync passes --check');

  // Drop one generated entry from two files: the report names the first of them in file order, and writes nothing.
  const entry = /\n\s*"@scope\/pkg\/foo\/bar-baz": \[[^\]]*\],?/;
  const drifted = ['apps/atlas/tsconfig.json', 'apps/playground/tsconfig.json'];
  for (const file of drifted) {
    const text = readFileSync(path.join(root, file), 'utf8');
    assert.match(text, entry, `${file} holds the entry to remove`);
    write(root, file, text.replace(entry, ''));
  }
  const before = drifted.map((file) => readFileSync(path.join(root, file), 'utf8'));
  const checked = runSync(root, '--check');
  assert.equal(checked.status, 1, `--check exits 1 on drift: ${checked.stdout}${checked.stderr}`);
  assert.match(checked.stderr, /apps\/playground\/tsconfig\.json/);
  assert.deepEqual(
    drifted.map((file) => readFileSync(path.join(root, file), 'utf8')),
    before,
    '--check leaves the files alone',
  );

  assert.equal(runSync(root).status, 0, 'the sync repairs the drift');
  assert.equal(runSync(root, '--check').status, 0, 'and --check passes again');
});

test('the sync keeps comments and other options byte-identical', () => {
  for (const eol of ['\n', '\r\n']) {
    const root = tempRoot();
    makePackage(root);
    makeTsconfigs(root, staleBlock.replaceAll('\n', eol), eol);

    const written = runSync(root);
    assert.equal(written.status, 0, `the sync writes the three files: ${written.stderr}`);

    const blank = (text) => text.replace(/"paths": \{[^}]*\}/, '"paths": {}');
    const original = blank(tsconfigText(staleBlock.replaceAll('\n', eol), eol));
    const expected = {
      'tsconfig.typecheck.json': {
        '@src/*': ['src/*'],
        '@scope/pkg': ['src/index.ts'],
        '@scope/pkg/foo/bar-baz': ['src/foo/barBaz/index.ts'],
      },
      'apps/playground/tsconfig.json': {
        '@scope/pkg': ['../../src/index.ts'],
        '@scope/pkg/foo/bar-baz': ['../../src/foo/barBaz/index.ts'],
      },
      'apps/atlas/tsconfig.json': {
        '@scope/pkg': ['../../src/index.ts'],
        '@scope/pkg/foo/bar-baz': ['../../src/foo/barBaz/index.ts'],
      },
    };
    for (const file of tsconfigFiles) {
      const text = readFileSync(path.join(root, file), 'utf8');
      assert.equal(blank(text), original, `${file}: everything outside the paths block is byte-identical`);
      assert.deepEqual(readPaths(root, file).paths, expected[file], `${file}: one exact entry per JS export`);
      assert.equal(text.includes('\r\n'), eol === '\r\n', `${file}: the line ending is kept`);
      assert.equal(text.replaceAll('\r\n', '\n').includes('\r'), false, `${file}: no stray carriage return`);
    }

    const again = tsconfigFiles.map((file) => readFileSync(path.join(root, file), 'utf8'));
    assert.equal(runSync(root).status, 0);
    assert.deepEqual(
      tsconfigFiles.map((file) => readFileSync(path.join(root, file), 'utf8')),
      again,
      'a second sync changes nothing',
    );
  }
});

test('copyStyles copies every .css export from its src twin', async () => {
  const { copyStyles } = await import(pathToFileURL(path.join(libRoot, 'scripts/copy-styles.mjs')).href);
  const root = tempRoot();
  makePackage(root, {
    styles: {
      './styles.css': './dist/index.css',
      './presentation/forms/point-control/styles.css': './dist/presentation/forms/pointControl/styles.css',
    },
  });
  write(root, 'src/index.css', '@theme { --a: 1; }\n');
  write(root, 'src/presentation/forms/pointControl/styles.css', '.point { color: red; }\n');
  // `./themes.css` is built by build-themes-css.mjs: it has no src twin and must not be copied or required.
  copyStyles(root);
  assert.equal(readFileSync(path.join(root, 'dist/index.css'), 'utf8'), '@theme { --a: 1; }\n');
  assert.equal(
    readFileSync(path.join(root, 'dist/presentation/forms/pointControl/styles.css'), 'utf8'),
    '.point { color: red; }\n',
  );
  assert.equal(existsSync(path.join(root, 'dist/themes.css')), false);
  assert.equal(existsSync(path.join(root, 'dist/themes.json')), false);
});

test('copyStyles throws on a missing source', async () => {
  const { copyStyles } = await import(pathToFileURL(path.join(libRoot, 'scripts/copy-styles.mjs')).href);
  const root = tempRoot();
  makePackage(root, {
    styles: { './styles.css': './dist/index.css', './extra/styles.css': './dist/extra/styles.css' },
  });
  write(root, 'src/index.css', '.a {}\n');
  assert.throws(() => copyStyles(root), /no source: \.\/extra\/styles\.css -> src\/extra\/styles\.css/);
  assert.equal(existsSync(path.join(root, 'dist/index.css')), false, 'nothing is copied when one source is missing');
});

test('the CLI runs through a symlinked path and --root needs a value', () => {
  const root = tempRoot();
  makePackage(root);
  makeTsconfigs(root);
  assert.equal(runSync(root).status, 0, 'the sync writes the three files');
  const file = 'apps/atlas/tsconfig.json';
  write(
    root,
    file,
    readFileSync(path.join(root, file), 'utf8').replace(/\n\s*"@scope\/pkg\/foo\/bar-baz": \[[^\]]*\],?/, ''),
  );

  const links = tempRoot();
  const link = path.join(links, 'sync.mjs');
  symlinkSync(syncScript, link);
  const checked = spawnSync(process.execPath, [link, '--check', '--root', root], { encoding: 'utf8' });
  assert.equal(
    checked.status,
    1,
    `--check through a symlink still reports the drift: ${checked.stdout}${checked.stderr}`,
  );
  assert.match(checked.stderr, /apps\/atlas\/tsconfig\.json/);

  const bare = spawnSync(process.execPath, [syncScript, '--check', '--root'], { encoding: 'utf8', cwd: root });
  assert.equal(bare.status, 1, `--root without a value is a usage error: ${bare.stdout}${bare.stderr}`);
  assert.match(bare.stderr, /--root needs a directory/);
});

test('the typecheck script runs the --check step before the compiler', () => {
  const typecheck = manifest.scripts.typecheck;
  const check = typecheck.indexOf('sync-tsconfig-paths.mjs --check');
  const compiler = typecheck.search(/\b(vue-tsc|tsc)\b/);
  assert.ok(check >= 0, `typecheck runs sync-tsconfig-paths.mjs --check: ${typecheck}`);
  assert.ok(compiler > check, `the --check step comes before vue-tsc/tsc: ${typecheck}`);
});

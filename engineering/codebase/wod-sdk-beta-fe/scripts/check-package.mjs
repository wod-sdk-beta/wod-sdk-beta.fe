import { execFileSync } from 'node:child_process';
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { build } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scratch = mkdtempSync(join(tmpdir(), 'fe-package-'));
let installed;
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function run(command, args, cwd = scratch) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function linkDependency(name) {
  const target = join(scratch, 'node_modules', name);
  if (existsSync(target)) return;
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(realpathSync(join(root, 'node_modules', name)), target, 'dir');
}

// Only these public adapters may require optional peers.
const adapters = {
  './router': ['vue-router'],
  './query': ['@tanstack/vue-query'],
  './query/testing': ['@tanstack/vue-query', '@vue/test-utils'],
  './forms-engine/tanstack': ['@tanstack/vue-form'],
  './foundation/net/signalr': ['@microsoft/signalr'],
};

try {
  const packed = JSON.parse(
    run(
      'npm',
      ['pack', '--json', '--ignore-scripts', '--cache', join(scratch, 'cache'), '--pack-destination', scratch],
      root,
    ),
  )[0];
  const modules = join(scratch, 'node_modules');
  const packageRoot = join(modules, manifest.name);
  mkdirSync(packageRoot, { recursive: true });
  run('tar', ['-xzf', join(scratch, packed.filename), '--strip-components=1', '-C', packageRoot]);

  for (const file of packed.files) {
    if (!file.path.startsWith('dist/') && !['package.json', 'README.md', 'LICENSE'].includes(file.path)) {
      throw new Error(`Unexpected published file: ${file.path}`);
    }
  }

  const published = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'));
  function verifyTarget(target) {
    if (typeof target === 'string') {
      if (!target.startsWith('./') || !existsSync(join(packageRoot, target))) {
        throw new Error(`Missing packed export: ${target}`);
      }
    } else {
      for (const value of Object.values(target)) verifyTarget(value);
    }
  }
  for (const target of Object.values(published.exports)) verifyTarget(target);

  // The date and decimal engines stay with the modules that use them. Shared output chunks once merged light
  // components with date and number modules, so a packed file imported an engine none of its own modules used.
  const engines = ['temporal-polyfill', 'bignumber.js'];
  let engineFiles = 0;
  for (const { path } of packed.files.filter((file) => file.path.endsWith('.js'))) {
    const code = readFileSync(join(packageRoot, path), 'utf8');
    const used = engines.filter((engine) => code.includes(`"${engine}"`) || code.includes(`'${engine}'`));
    if (used.length === 0) continue;
    engineFiles++;
    const { sources, sourcesContent } = JSON.parse(readFileSync(join(packageRoot, `${path}.map`), 'utf8'));
    for (const engine of used) {
      const strays = sources.filter((_, index) => !sourcesContent?.[index]?.includes(`'${engine}'`));
      if (strays.length > 0) throw new Error(`${path} imports ${engine} for modules that never use it: ${strays}`);
    }
  }
  console.log(`check-package: ${engineFiles} packed files import a date or decimal engine, each for its own module.`);

  // A packed module that imports an `index.js` would load the whole capability for one symbol.
  for (const { path } of packed.files.filter((file) => /(?<!\/index)\.js$/.test(file.path))) {
    const barrel = /^(?:import|export) [^;]*?["'](\.[^"']*\/index\.js)["']/m.exec(
      readFileSync(join(packageRoot, path), 'utf8'),
    );
    if (barrel) throw new Error(`${path} imports a barrel: ${barrel[1]}`);
  }

  const optional = published.peerDependenciesMeta ?? {};
  for (const name of Object.keys(published.dependencies ?? {})) linkDependency(name);
  for (const name of Object.keys(published.peerDependencies ?? {})) {
    if (!optional[name]?.optional) linkDependency(name);
  }

  const entries = Object.entries(published.exports).filter(([, value]) => typeof value === 'object' && value.import);
  const specifier = (key) => published.name + (key === '.' ? '' : key.slice(1));
  const importEntries = (keys, cwd = scratch) =>
    run(
      process.execPath,
      ['--input-type=module', '-e', keys.map((key) => `await import(${JSON.stringify(specifier(key))});`).join('\n')],
      cwd,
    );
  const core = entries.map(([key]) => key).filter((key) => !adapters[key]);
  importEntries(core);

  // Exercise numeric values from the actual archive, with no source aliases or development transforms.
  run(process.execPath, [
    '--input-type=module',
    '-e',
    `
    import { ExactNumber } from '${published.name}/foundation/numbers';
    import { LosslessJson } from '${published.name}/foundation/json';
    const parsed = LosslessJson.parse('{"id":9223372036854775807,"amount":0.1}');
    const increment = ExactNumber.parse('0.2');
    if (!parsed.ok || !increment.ok) throw new Error('Packed numeric parse failed');
    const sum = parsed.value.amount.add(increment.value);
    if (!sum.ok || sum.value.toString() !== '0.3') throw new Error('Packed exact arithmetic failed');
    const encoded = LosslessJson.stringify({ id: parsed.value.id, amount: sum.value });
    if (!encoded.ok || encoded.value !== '{"id":9223372036854775807,"amount":0.3}')
      throw new Error('Packed numeric wire round trip failed');
  `,
  ]);

  // Compile through package exports without optional peers or source aliases.
  const typecheck = (keys, cwd = scratch) => {
    writeFileSync(
      join(cwd, 'consumer.mts'),
      keys
        .map((key, index) => `import * as Entry${index} from ${JSON.stringify(specifier(key))};\nvoid Entry${index};`)
        .join('\n'),
    );
    writeFileSync(
      join(cwd, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          module: 'ESNext',
          moduleResolution: 'Bundler',
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          types: [],
          skipLibCheck: false,
        },
        files: ['consumer.mts'],
      }),
    );
    run(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', join(cwd, 'tsconfig.json')], cwd);
  };

  // Compile actual templates against packed declarations: TS-only import probes miss generic slot regressions.
  const templateCheck = (cwd = scratch) => {
    for (const fixture of ['consumer.vue', 'consumer-invalid.vue']) {
      copyFileSync(join(root, 'scripts/fixtures', fixture), join(cwd, fixture));
    }
    const config = (file) =>
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          module: 'ESNext',
          moduleResolution: 'Bundler',
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          types: [],
          skipLibCheck: false,
        },
        vueCompilerOptions: { strictTemplates: true },
        files: [file],
      });
    const command = [join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), '-p', join(cwd, 'tsconfig-template.json')];
    writeFileSync(join(cwd, 'tsconfig-template.json'), config('consumer.vue'));
    run(process.execPath, command, cwd);
    writeFileSync(join(cwd, 'tsconfig-template.json'), config('consumer-invalid.vue'));
    let diagnostics = '';
    try {
      run(process.execPath, command, cwd);
    } catch (error) {
      diagnostics = String(error.stdout ?? '') + String(error.stderr ?? '');
    }
    if (
      !diagnostics.includes('TS2322') ||
      !diagnostics.includes("Property 'toFixed' does not exist on type 'string'")
    ) {
      throw new Error(`Packed Vue templates lost model or field-slot type safety:\n${diagnostics}`);
    }
  };
  typecheck(core);
  templateCheck();

  for (const [key, peers] of Object.entries(adapters)) {
    for (const peer of peers) {
      if (!published.peerDependencies?.[peer] || !optional[peer]?.optional) {
        throw new Error(`Adapter peer must be declared optional: ${key} -> ${peer}`);
      }
      linkDependency(peer);
    }
    importEntries([key]);
    typecheck([key]);
    // These entries are directory symlinks; unlink the fixture without following its target.
    for (const peer of peers) unlinkSync(join(modules, peer));
  }
  for (const peers of Object.values(adapters)) for (const peer of peers) linkDependency(peer);
  typecheck(entries.map(([key]) => key));

  // A consumer's own sources contain no SDK utility tokens. The shipped CSS must register its package sources.
  linkDependency('tailwindcss');
  writeFileSync(
    join(scratch, 'main.ts'),
    `import { Button } from '${published.name}/presentation/actions';\n` +
      `import '${published.name}/styles.css';\nexport { Button };\n`,
  );
  const bundles = await build({
    root: scratch,
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    build: {
      write: false,
      minify: false,
      cssMinify: false,
      lib: { entry: join(scratch, 'main.ts'), formats: ['es'], cssFileName: 'consumer' },
    },
  });
  const css = (Array.isArray(bundles) ? bundles : [bundles])
    .flatMap((bundle) => bundle.output)
    .filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
    .map((item) => String(item.source))
    .join('\n');
  for (const token of ['.h-9', 'outline-hidden', 'forced-colors: active', '--color-primary']) {
    if (!css.includes(token)) throw new Error(`Packed consumer CSS omits SDK styling: ${token}`);
  }
  console.log('check-package: production consumer bundles packed JavaScript and generates SDK utility CSS.');

  // A component-only consumer can scan PointInput without pulling the package-wide utility surface.
  writeFileSync(
    join(scratch, 'point-input.css'),
    `@import 'tailwindcss' source(none);\n` +
      `@import '${published.name}/presentation/forms/point-input/styles.css';\n` +
      `@theme { --color-border: #ccc; --color-ring: #000; --color-primary: #000; }\n`,
  );
  writeFileSync(join(scratch, 'point-input.ts'), `import './point-input.css';\n`);
  const pointBundles = await build({
    root: scratch,
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    build: {
      write: false,
      minify: false,
      cssMinify: false,
      lib: { entry: join(scratch, 'point-input.ts'), formats: ['es'], cssFileName: 'point-input' },
    },
  });
  const pointCss = (Array.isArray(pointBundles) ? pointBundles : [pointBundles])
    .flatMap((bundle) => bundle.output)
    .filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
    .map((item) => String(item.source))
    .join('\n');
  for (const token of ['.aspect-square', '.touch-none', '.bg-primary']) {
    if (!pointCss.includes(token)) throw new Error(`PointInput CSS omits component styling: ${token}`);
  }
  if (pointCss.includes('.h-9')) throw new Error('PointInput CSS scanned unrelated SDK controls.');
  console.log('check-package: PointInput public stylesheet scans only its compiled component modules.');

  // A component-only toast consumer gets the host, card and countdown styling without the package-wide surface.
  writeFileSync(
    join(scratch, 'toast-host.css'),
    `@import 'tailwindcss' source(none);\n` +
      `@import '${published.name}/presentation/feedback/toast-host/styles.css';\n` +
      `@theme { --color-popover: #fff; --color-popover-foreground: #111; --color-border: #ccc; --color-primary: #000; ` +
      `--color-destructive-soft-foreground: #900; }\n`,
  );
  writeFileSync(join(scratch, 'toast-host.ts'), `import './toast-host.css';\n`);
  const toastBundles = await build({
    root: scratch,
    configFile: false,
    logLevel: 'silent',
    plugins: [tailwindcss()],
    build: {
      write: false,
      minify: false,
      cssMinify: false,
      lib: { entry: join(scratch, 'toast-host.ts'), formats: ['es'], cssFileName: 'toast-host' },
    },
  });
  const toastCss = (Array.isArray(toastBundles) ? toastBundles : [toastBundles])
    .flatMap((bundle) => bundle.output)
    .filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
    .map((item) => String(item.source))
    .join('\n');
  for (const token of [
    '--toast-width',
    '.bg-popover',
    '.z-toast',
    '.origin-left',
    '--animate-slide-in-right',
    '--toast-motion-transform',
    '--toast-available-height',
    '.stroke-primary',
    '.text-destructive-soft-foreground',
    '.min-h-6',
    '@keyframes indeterminate',
  ]) {
    if (!toastCss.includes(token)) throw new Error(`ToastHost CSS omits component styling: ${token}`);
  }
  if (toastCss.includes('.h-9')) throw new Error('ToastHost CSS scanned unrelated SDK controls.');
  console.log('check-package: ToastHost public stylesheet scans only its compiled toast modules.');
  // JS-only production consumers; Vue is external, all other dependencies are included.
  // UI ceilings retain headroom while rejecting the previous duplicate class-merge engine.
  // Each consumer also lists the date and decimal engines its symbol really needs.
  // Button carries the SDK Tooltip (and its positioner) for `unavailableLabel` since F07: ~29.7 kB, still below a
  // duplicate class-merge engine.
  // createApiClient carries the F5 credential-origin and Retry-After logic: 4_325 gzip bytes before it, 4_629 with it
  // (the home-origin check, the Retry-After reader, a token read per attempt), so 4_850 keeps about 5% headroom.
  // LoadMoreButton and ToastHost write counts: the exact-number formatter behind them cost bignumber.js, 14 kB each.
  // A schema only asks whether a value is exact; asking through `ExactNumber` put 12_868 gzip bytes into this one.
  for (const [entry, symbol, maximumGzip, needs = []] of [
    ['presentation/actions', 'Button', 32_000],
    ['presentation/actions', 'LoadMoreButton', 34_500],
    ['presentation/feedback/toast-host', 'ToastHost', 58_000],
    ['presentation/display', 'Text', 18_000],
    ['presentation/display', 'Card', 19_500],
    ['foundation/http', 'createApiClient', 4_850],
    ['foundation/numbers', 'ExactNumber', 12_500, ['bignumber.js']],
    ['foundation/validators', 'modelSchema, string', 2_300],
  ]) {
    const file = join(scratch, `budget-${symbol.replace(/\W+/g, '-')}.mjs`);
    writeFileSync(file, `import { ${symbol} } from '${published.name}/${entry}'; globalThis.__sdkBudget = [${symbol}];`);
    const result = await build({
      root: scratch,
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        minify: 'esbuild',
        rollupOptions: { input: file, external: ['vue'], output: { format: 'es' } },
      },
    });
    const chunks = (Array.isArray(result) ? result : [result])
      .flatMap((bundle) => bundle.output)
      .filter((item) => item.type === 'chunk');
    const bundled = new Set(chunks.flatMap((item) => Object.keys(item.modules)));
    for (const engine of engines) {
      const included = [...bundled].some((id) => id.includes(`/node_modules/${engine}/`));
      if (included !== needs.includes(engine)) {
        throw new Error(
          `${symbol} consumer ${included ? 'bundles' : 'lost'} ${engine}; it needs: ${needs.join(', ') || 'none'}`,
        );
      }
    }
    const code = chunks.map((item) => item.code).join('');
    const size = gzipSync(code).length;
    if (size > maximumGzip) throw new Error(`${symbol} consumer exceeds gzip budget: ${size} > ${maximumGzip}`);
    console.log(`check-package: ${symbol} JS consumer ${size}/${maximumGzip} gzip bytes.`);
  }
  // A production consumer reads its own build env. A bundler inlines `import.meta.env` only in the app's own
  // modules, so the app passes it in; the packed config source must resolve a value from that argument.
  const envDir = join(scratch, 'config-env');
  mkdirSync(envDir);
  writeFileSync(join(envDir, '.env.production'), 'VITE_SDK_SENTINEL=packed-consumer-sentinel\n');
  const envEntry = join(scratch, 'config-env.mjs');
  writeFileSync(
    envEntry,
    `import { defineConfig, importMetaEnvSource, str } from '${published.name}/foundation/config';\n` +
      `export const config = defineConfig({ SDK_SENTINEL: str() }, { prefix: 'VITE_', env: import.meta.env });\n` +
      `export const source = importMetaEnvSource(import.meta.env).VITE_SDK_SENTINEL;\n`,
  );
  const envResult = await build({
    root: scratch,
    configFile: false,
    logLevel: 'silent',
    mode: 'production',
    envDir,
    build: { write: false, minify: 'esbuild', lib: { entry: envEntry, formats: ['es'], fileName: 'config-env' } },
  });
  const envCode = (Array.isArray(envResult) ? envResult : [envResult])
    .flatMap((bundle) => bundle.output)
    .filter((item) => item.type === 'chunk')
    .map((item) => item.code)
    .join('\n');
  const envBundle = join(scratch, 'config-env-bundle.mjs');
  writeFileSync(envBundle, envCode);
  const envModule = await import(pathToFileURL(envBundle).href);
  if (envModule.config.SDK_SENTINEL !== 'packed-consumer-sentinel' || envModule.source !== 'packed-consumer-sentinel') {
    throw new Error('Packed config source did not read the consumer build env passed to it.');
  }
  console.log('check-package: production consumer config reads its own import.meta.env through the packed source.');

  if (process.argv.includes('--install')) {
    // Separate root prevents Node/TypeScript resolving through the linked fixture's ancestor node_modules.
    installed = mkdtempSync(join(tmpdir(), 'fe-installed-'));
    const dependencies = { [published.name]: `file:${join(scratch, packed.filename)}` };
    for (const peer of Object.keys(published.peerDependencies ?? {})) {
      dependencies[peer] = JSON.parse(readFileSync(join(root, 'node_modules', peer, 'package.json'), 'utf8')).version;
    }
    writeFileSync(join(installed, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
    run(
      'npm',
      [
        'install',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--package-lock=false',
        '--cache',
        join(scratch, 'cache'),
      ],
      installed,
    );
    importEntries(
      entries.map(([key]) => key),
      installed,
    );
    typecheck(
      entries.map(([key]) => key),
      installed,
    );
    templateCheck(installed);
    console.log('check-package: clean npm tarball install passes without workspace dependency links.');
  }
  console.log(
    `check-package: ${Object.keys(published.exports).length} packed exports exist; ` +
      `${core.length} entries import/typecheck without optional peers; all ${entries.length} entries pass with adapters.`,
  );
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex !== -1) {
    const output = process.argv[outputIndex + 1];
    if (!output) throw new Error('--output requires a tarball path');
    const archive = join(scratch, packed.filename);
    copyFileSync(archive, resolve(output), constants.COPYFILE_EXCL);
    const integrity = createHash('sha512').update(readFileSync(archive)).digest('base64');
    console.log(`check-package: verified ${published.name}@${published.version}; sha512-${integrity}`);
  }
} catch (error) {
  if (error.stdout) process.stderr.write(error.stdout);
  if (error.stderr) process.stderr.write(error.stderr);
  throw error;
} finally {
  if (installed) rmSync(installed, { recursive: true, force: true });
  rmSync(scratch, { recursive: true, force: true });
}

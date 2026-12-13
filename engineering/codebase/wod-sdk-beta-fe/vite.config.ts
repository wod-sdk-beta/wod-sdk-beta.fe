import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import { packageEntries } from './apps/lib-source-alias.mjs';

const here = dirname(fileURLToPath(import.meta.url));

const pkg = JSON.parse(readFileSync(resolve(here, 'package.json'), 'utf8')) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

// The manifest owns the public entry list (`packageEntries` throws when a JavaScript export has no source); each
// entry is named for its output file, `src/formsEngine/index.ts` -> `formsEngine/index`.
const entry = Object.fromEntries(
  packageEntries(here).map(({ source }) => [source.replace(/^src\//, '').replace(/\.ts$/, ''), source]),
);

// tsup auto-externalizes `dependencies` + `peerDependencies`; Vite's lib mode does not, so
// reproduce it here — otherwise `clsx`/`tailwind-merge`/… get inlined into all ~50 entries.
// `@vue/test-utils` (a devDep) is external only so the `query/testing` entry references it
// rather than inlining it.
const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
  '@vue/test-utils',
];

const isExternal = (id: string) =>
  id.startsWith('node:') || externalPackages.some((name) => id === name || id.startsWith(`${name}/`));

export default defineConfig({
  resolve: {
    // Mirrors the `@src/*` path in tsconfig.json — tests reach back into source through it.
    alias: { '@src': resolve(here, 'src') },
  },
  plugins: [
    vue(),
    dts({
      tsconfigPath: resolve(here, 'tsconfig.json'),
      entryRoot: resolve(here, 'src'),
      outDir: resolve(here, 'dist'),
      include: ['src/**/*.ts', 'src/**/*.vue'],
      exclude: ['src/**/*.test.ts', 'src/**/*.test.vue'],
      // One .d.ts per source file, mirroring `dist/` 1:1 — no rollup of types (the React
      // package hit rollup-plugin-dts ENFILE issues on macOS; keep the flat emit here too).
      rollupTypes: false,
      insertTypesEntry: false,
      staticImport: false,
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: true,
    minify: false,
    // Every entry keeps its own CSS import graph out of a single shared bundle; `src/index.css`
    // is copied verbatim by the `build` script (consumers run it through their own Tailwind).
    cssCodeSplit: true,
    lib: {
      entry,
      formats: ['es'],
    },
    rollupOptions: {
      external: isExternal,
      output: {
        // One output file per source module, mirroring `src/`: shared chunks merged unrelated modules, so a light
        // component's chunk statically imported `temporal-polyfill` / `bignumber.js` for a sibling it never used.
        // Per-module files keep every dependency with the module that uses it; consumers tree-shake by module.
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});

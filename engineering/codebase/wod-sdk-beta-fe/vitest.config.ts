import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { playwright } from '@vitest/browser-playwright';
import { readdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { libSourceAliases } from './apps/lib-source-alias.mjs';
import { chromiumLaunch } from './scripts/chromium-launch.mjs';
import { CoarseLastSequencer } from './tests/support/CoarseLastSequencer';

// Tests live under `tests/` (source-only `src/`); they reach back into source via the
// `@src/*` alias (mirrors the `tsconfig.json` path). Applied per project so every project
// (unit · ssr · dom · browser) resolves it.
const srcAlias = libSourceAliases(fileURLToPath(new URL('.', import.meta.url)), [
  { find: '@src', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
]);

/* The two suffixes the smoke layer routes on, excluded from every project that is not theirs. */
const smokeSuffixes = ['**/*.ssr.test.ts', '**/*.dom.test.ts'];

/*
 * The forced-colors instance reruns only the browser files that assert forced-colours behaviour: those reading
 * `(forced-colors: active)` themselves or through a support harness's `isForcedColors` and not skipping every block
 * under it, found by content so a new one joins on its own. Kept by path, the files a red release-fe run failed under
 * forced-colors Chromium while plain Chromium passed them (TooltipLayer in 45581132548, MapLinks in 45592858155) or
 * failed there too (CarouselSwipe in 45592858155), and TooltipFade, whose spec names a forced-colors run.
 */
const forcedColorsCaught = [
  'tests/unit/presentation/overlays/TooltipLayer.browser.test.ts',
  'tests/unit/presentation/overlays/TooltipFade.browser.test.ts',
  'tests/unit/domain/maps/MapLinks.browser.test.ts',
  'tests/unit/presentation/display/CarouselSwipe.browser.test.ts',
];
const packageRoot = fileURLToPath(new URL('.', import.meta.url));

/** A file whose every top-level block skips itself under forced colours has nothing to run there. */
function runsUnderForcedColors(source: string): boolean {
  if (!/forced-colors|isForcedColors/.test(source)) return false;
  const blocks = source.match(/^(?:describe|it|test)\b.*$/gm) ?? [];
  return !blocks.every((block) => /^(?:describe|it)\.skipIf\(isForcedColors(?:\)| \|\|)/.test(block));
}

const forcedColorsFiles = [
  ...new Set([
    ...readdirSync(join(packageRoot, 'tests/unit'), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(browser|component)\.test\.ts$/.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name))
      .filter((file) => runsUnderForcedColors(readFileSync(file, 'utf8')))
      .map((file) => relative(packageRoot, file)),
    ...forcedColorsCaught,
  ]),
];

/*
 * The node projects keep one module graph per worker, so a file skips re-importing the source. What that sharing would
 * carry into the next test is reset between tests: spies, stubbed globals, and under dom the document (`DomReset.ts`).
 */
const sharedWorker = { isolate: false, restoreMocks: true, unstubGlobals: true };

/* The gate's build beside the tests may hold a worker still for seconds, and a cheap test then passes 5 s. */
const patience = process.env.CI ? { testTimeout: 20_000, hookTimeout: 20_000 } : {};

/*
 * The most node workers, and the most pages of a browser, under CI. Every browser keeps its pages open until the last
 * browser is done, at 250 to 550 MB each; with one per CPU beside the build, the pre-push gate ran its 14 GB Docker
 * machine out of memory and the kernel killed a Chromium page. One number for all: vitest refuses projects of one
 * group that differ.
 */
const workers = process.env.CI ? { maxWorkers: Math.max(1, Math.min(4, availableParallelism() - 1)) } : {};

/*
 * Four projects:
 *  - unit    — node, pure logic: the framework-agnostic engines under the components
 *              (`foundation/*`, `domain/*`, `feedback` / `reporting` / `flags` / `auth`,
 *              `formsEngine`). Node is load-bearing here too, not just in `ssr`: with no
 *              `localStorage` and no `indexedDB`, a slice that forgot its capability guard
 *              throws on the first read rather than degrading.
 *  - ssr     — node, `renderToString` only. NO DOM globals, deliberately: the whole point of
 *              the tier is that a component touching `window`/`document` at setup or from an
 *              `immediate: true` watcher throws here. Giving this project a DOM environment
 *              would silently retire the tier.
 *  - dom     — happy-dom, mounts SFCs via @vue/test-utils. Interaction tests.
 *  - browser — real chromium, for anything needing layout, real focus, or true event timing.
 *
 * Test routing:
 *   `*.browser.test.ts` = needs a real DOM → browser project
 *   `*.dom.test.ts`     = mounts an SFC → dom project
 *   `*.ssr.test.ts`     = server-render only, must run WITHOUT a DOM → ssr project
 *   plain `*.test.ts` in the logic layers = pure logic → unit project
 */
export default defineConfig({
  resolve: { alias: srcAlias },
  test: {
    /* Files that switch touch emulation on run last: Linux Chromium cannot hand its mouse back (tests/support/CoarsePointer.ts). */
    sequence: { sequencer: CoarseLastSequencer },
    projects: [
      {
        plugins: [vue()],
        resolve: { alias: srcAlias },
        test: {
          ...sharedWorker,
          ...patience,
          ...workers,
          name: 'unit',
          environment: 'node',
          include: [
            'tests/unit/foundation/**/*.test.ts',
            // Source guards over the component groups.
            'tests/unit/presentation/**/*.test.ts',
            'tests/unit/domain/**/*.test.ts',
            'tests/unit/{router,query,auth,feedback,reporting,formsEngine,flags}/**/*.test.ts',
            // Package-wide checks that read the manifest and the source tree.
            'tests/unit/*.test.ts',
            // The atlas app's content graph and link codecs — pure data, no DOM.
            'tests/unit/atlas/**/*.test.ts',
          ],
          exclude: ['**/*.browser.test.ts', '**/*.component.test.ts', ...smokeSuffixes],
        },
      },
      {
        plugins: [vue()],
        resolve: { alias: srcAlias },
        test: {
          ...sharedWorker,
          ...patience,
          ...workers,
          name: 'ssr',
          environment: 'node',
          include: ['tests/unit/**/*.ssr.test.ts'],
        },
      },
      {
        plugins: [vue()],
        resolve: { alias: srcAlias },
        test: {
          ...sharedWorker,
          ...patience,
          ...workers,
          name: 'dom',
          environment: 'happy-dom',
          include: ['tests/unit/**/*.dom.test.ts'],
          /* The order matters: the warning check's after-hook must run after the unmount `DomReset` registers. */
          setupFiles: ['./tests/support/FailOnVueWarn.ts', './tests/support/DomReset.ts'],
          environmentOptions: {
            /*
             * An `<iframe src>` or a link opening a tab takes its URL and connects nowhere. The iframe setting that
             * blocks loading (`disableIframePageLoading`) would drop the frame's document too.
             */
            happyDOM: {
              settings: { navigation: { disableChildFrameNavigation: true, disableChildPageNavigation: true } },
            },
          },
        },
      },
      {
        plugins: [vue(), tailwindcss()],
        resolve: { alias: srcAlias },
        optimizeDeps: { include: ['lossless-json', 'bignumber.js', 'axe-core'] },
        test: {
          name: 'browser',
          ...workers,
          /* The browsers start once the node projects are done and their workers have given their memory back. */
          sequence: { groupOrder: 1 },
          // Real-input browser tests on a shared runner get 2 retries; a retried pass is still shown in the report.
          retry: process.env.CI ? 2 : 0,
          setupFiles: ['./tests/support/FailOnVueWarn.ts', './tests/support/ParkRealPointer.ts'],
          include: ['tests/unit/**/*.component.test.ts', 'tests/unit/**/*.browser.test.ts'],
          /* The files of a browser share one page and its module graph, so each file skips re-importing the source. */
          isolate: false,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: 'chromium', name: 'chromium', provider: playwright({ launchOptions: chromiumLaunch }) },
              /*
               * One Firefox test file at a time. Playwright opens each parallel file in its own Firefox window, and
               * the windows take OS focus from each other; a test whose window just lost it keeps
               * `document.activeElement` but drops `:focus`, and Firefox skips a focused button's Enter activation
               * (keydown and keypress still arrive, no click follows). Chromium and WebKit hold focus per page.
               * Playwright's `focusmanager.testmode` does not prevent it: parallel Firefox failed again 2026-11-29.
               * `fileParallelism: false` gives Firefox one window but keeps the project's worker count, so it runs
               * beside the other browsers; `maxWorkers: 1` made vitest run it alone after every other project.
               */
              { browser: 'firefox', name: 'firefox', fileParallelism: false },
              { browser: 'webkit', name: 'webkit' },
              {
                browser: 'chromium',
                name: 'chromium-forced-colors',
                provider: playwright({ launchOptions: chromiumLaunch, contextOptions: { forcedColors: 'active' } }),
                /* A dozen and a half short files: one page is done with them long before Firefox. */
                fileParallelism: false,
                include: forcedColorsFiles,
              },
            ],
          },
        },
      },
    ],
  },
});

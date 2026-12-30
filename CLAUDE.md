# wod-sdk-beta.fe

## What is this

The fe sdk. It publishes one package, the Vue `@wod-sdk-beta/fe` (npm name `ui-vue` through `0.0.17`), from
`engineering/codebase/wod-sdk-beta-fe/`. Run every command from that directory: the repository root is not a pnpm
package. A legacy React package also lives in this repo for four products: see
[Legacy React package](#legacy-react-package).

> **Beta-forever rules**: no CHANGELOG, no PR gates, direct main releases, fix-forward when broken. `release-fe.yml`
> runs on a push that touches the package: it gates types, lint, format, tests, build and the packed consumer, then
> auto-bumps `0.0.y` and publishes to GitHub Packages. Git log is the changelog; renames and breaking changes go in the
> package's `MIGRATION.md`.

## Commands

From `engineering/codebase/wod-sdk-beta-fe/` (Node 20+, pnpm 9; the pnpm workspace is the package plus `apps/*`).

| Command                        | Runs                                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`               | `scripts/sync-tsconfig-paths.mjs --check` (the generated tsconfig `paths` against `package.json#exports`), `vue-tsc` over `tsconfig.typecheck.json`, `check:capabilities`, `scripts/check-sfc.mjs` (the real `compileScript` over every SFC; `vue-tsc` alone does not prove an SFC builds), then `check:usage` (`scripts/check-usage.mjs`: a prop, event or slot a component does not declare, which `vue-tsc` lets through; `--help` shows how a product runs it before a re-pin) |
| `pnpm lint`                    | ESLint 9 flat config: `typescript-eslint`, `eslint-plugin-vue` (`flat/essential`), `eslint-plugin-boundaries`                                         |
| `pnpm format` / `format:check` | Prettier over `{src,tests}/**/*.{ts,vue,css}`                                                                                                         |
| `pnpm test`                    | `vitest run`, every project; also `test:unit`, `test:browser` (Chromium, forced-colors Chromium, Firefox, WebKit), `test:watch`, `test:ui`, `coverage` |
| `pnpm build`                   | Vite library mode with `vite-plugin-dts`, `scripts/copy-styles.mjs` copies the stylesheet exports from their `src/` twins, then `scripts/build-themes-css.mjs` writes `dist/themes.css` and `dist/themes.json`; `pnpm dev` watches it |
| `pnpm check:package`           | the built package (`scripts/check-package.mjs`); run after `pnpm build`                                                                               |
| `pnpm gate`                    | CI's Linux checks in Docker, once before a push touching the package: `engineering/development/rules.md` § Pre-push gate                             |
| `pnpm playground`              | the Vite playground app (`apps/playground`)                                                                                                           |

## Layout

Source is `src/` of the package (source-only; tests are under `tests/`, tool configs sit beside `package.json`).

- `src/foundation/<capability>/` -- platform and infrastructure, one folder per capability (`http`, `storage`,
  `datetime`, `dom`, `themes`, `primitives`, `icons`, `validators`, …). No upward deps; ESLint enforces. `primitives/`
  is the headless layer (`slot`, `portal`, `focusScope`, `anchoredPositioner`, `dismissableLayer`, …).
- `src/domain/*` -- pure types and operations that may import foundation only.
- `src/presentation/{actions,display,feedback,forms,layout,nav,overlays}` -- the Vue components. They may import
  foundation, domain, any sibling presentation group, and the headless `feedback` and `reporting` layers.
- Standalone top-level layers beside them: `router`, `query`, `auth`, `feedback`, `reporting`, `formsEngine` and other
  headless layers. Each may import foundation and itself, plus the few extras `eslint.config.js` lists under
  `boundaries/element-types`; that file is the live layering rule.
- `package.json#exports` is the entry manifest: one subpath per capability (`./foundation/<name>`,
  `./presentation/<group>`, `./query`, `./router`, `./forms-engine/{house,tanstack}`) plus `./styles.css`,
  `./themes.css`, `./themes.json`. Every JavaScript export needs source at `src/<path>.ts` (`vite.config.ts` throws
  otherwise); kebab subpaths map to camelCase folders (`./forms-engine` is `src/formsEngine`). `src/index.ts` is a
  convenience barrel: consumers pull a slice by subpath. The exports are derived once, by `packageEntries` in
  `apps/lib-source-alias.mjs`: the build entries, the vite and vitest aliases and the `"paths"` block of
  `tsconfig.typecheck.json`, `apps/playground/tsconfig.json` and `apps/atlas/tsconfig.json` all follow it. After you add
  or rename an export run `node scripts/sync-tsconfig-paths.mjs`; `pnpm typecheck` fails on a stale block.
- Entries, optional peers and the runtime support matrix: the package `README.md`.
- `apps/playground/` -- Vite sandbox and executable demos; `apps/atlas/` -- the catalog app. Both read the library
  source through `apps/lib-source-alias.mjs`.
- `scripts/` -- build, package and capability checks, the exports-map generators (`sync-tsconfig-paths.mjs`,
  `copy-styles.mjs`, tested by `package-map.test.mjs`), and `ci-gate.sh`.

Docs under `engineering/`:

- `engineering/development/rules.md` -- agent working rules: Vue house rules, parallel lanes, convention sweeps, the
  pre-push gate.
- `engineering/planning/backlog.md` -- every unbuilt item; `engineering/planning/version-track/v{X.Y}/v{X.Y}.md` --
  one per version, newest = active.
- `engineering/architecture/` -- `architecture.md` (layering and ESLint mechanics; its header still says
  `@wod-beta/ui`), `vector-registry.md` (every vector, shipped or possible), `testing.md` (test plan and known harness
  gotchas), `theming.md`, `decisions/` (ADRs), `analysis/` (vector references), `templates/`.
- Vue component catalog: `apps/atlas` plus the `*.spec.md` file beside each module. `component-catalog.md` lists the
  legacy React package only.
- Package `MIGRATION.md` -- what each release changed for consumers.

## Tech catalog & roadmap

Source-of-truth for every UI tech, pattern, and browser API we may consider. Two co-located docs in [`engineering/architecture/analysis/ui-philosophy/`](./engineering/architecture/analysis/ui-philosophy/):

- **[`ideas.md`](./engineering/architecture/analysis/ui-philosophy/ideas.md)** — every UI tech / pattern / framework / cross-cutting vector / component / delegate / browser API (full MDN encyclopedia) / React+client ecosystem (sketch) that exists in Web2. **No verdicts** — pure inventory. Source of ideas; read when considering scope expansion.
- **[`targets.md`](./engineering/architecture/analysis/ui-philosophy/targets.md)** — verdict per item: **DONE / NOW / NEXT / LATER / MAYBE / SKIP / LOCKED**. Mirrors `ideas.md`'s structure. Read when deciding what to ship next.

When scope expansion is considered, walk `targets.md` first. If the desired vector is missing or marked **MAYBE/LATER**, raise it for triage and update both files. Treat these two as a paired source-of-truth — when one changes, sync the other.

## Casing convention

- Folders: `camelCase` (`numberInput/`, `actions/`, `formsEngine/`)
- Files: `PascalCase` (`Button.vue`, `Button.variants.ts`, `Button.spec.md`); composables are `UseX.ts` and export `useX`
  (`UseVisitInvitation.ts`)
- Index files: lowercase (`index.ts`)

### Shared/internal helper files (within a domain)

Each domain may co-locate non-component utility files beside its component folders. Use descriptive PascalCase plus a
role suffix:

| Suffix            | Use                                                      | Examples                                         |
| ----------------- | -------------------------------------------------------- | ------------------------------------------------ |
| `*Extensions.ts`  | Helpers that extend a built-in or external type          | `TemporalExtensions.ts`, `ColorExtensions.ts`    |
| `*.variants.ts`   | The `tailwind-variants` config of one component          | `Button.variants.ts`                             |
| `*Styles.ts`      | Shared `tailwind-variants` configurations                | `InputStyles.ts`                                 |

Do not add `*Helpers.ts` or duplicate `*.standard.md` rules: a utility takes the owning convention's suffix. These
files are not exported from the domain barrel; "internal" means absent from `index.ts`. `*Extensions.ts` is borrowed
from .NET extension methods and kept for consistency with the .NET-heavy WoD ecosystem.

## Per-component pattern

Every component lives in its own folder:

```
presentation/actions/button/
├── Button.vue           ← implementation (SFC, <script setup lang="ts">)
├── Button.spec.md       ← instance API contract: props, emits, slots, anatomy
├── Button.variants.ts   ← tailwind-variants config (when needed)
└── index.ts             ← barrel
```

- A new component ships source, spec, gallery fixture, focused DOM tests and the SSR/mount breadth cases, and passes
  the package gates (`engineering/development/rules.md`).
- Tests live under `tests/` and executable demos under `apps/playground/`; do not add colocated stories.
- A foundation module carries its `*.spec.md` beside the file it describes (`foundation/http/CreateApiClient.spec.md`);
  update the spec with the code in the same change.
- Vue source follows the workspace frontend conventions
  (`conventions/development/frontend/frontend-conventions.md` in wod-ws); the instance API contracts live in the
  adjacent `*.spec.md` files.

## Testing

`vitest.config.ts` defines four projects, routed by file suffix. Tests live under `tests/unit/`, mirroring `src/`, and
reach source through the `@src/*` alias.

| Project   | Environment | Files                                                                                                                                  |
| --------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `unit`    | node        | plain `*.test.ts` for the logic layers listed in `vitest.config.ts`; no DOM globals, so a missing capability guard throws              |
| `ssr`     | node        | `*.ssr.test.ts`: `renderToString` only, no DOM                                                                                         |
| `dom`     | happy-dom   | `*.dom.test.ts`: mounts SFCs with `@vue/test-utils`                                                                                    |
| `browser` | Playwright  | `*.browser.test.ts` and `*.component.test.ts`; instances `chromium`, `firefox`, `webkit` and `chromium-forced-colors`                  |

- Targeted run: `pnpm vitest run --project <name> <path>`, for example `--project dom tests/unit/presentation` or
  `--project chromium tests/unit/presentation/actions`. Path filters are substring matches.
- `tests/types/` holds type fixtures that `pnpm typecheck` compiles; `tests/support/` holds the shared harnesses.
- Test plan, tiers and known harness gotchas: `engineering/architecture/testing.md`. Builders run targeted tests only;
  `pnpm gate` runs the full suite once before a push.

## Versioning

- `0.0.y` forever. CI auto-bumps `y` on a push to `main` that touches the package, in a
  `chore: release fe v0.0.y [skip ci]` commit.
- No semver guarantees. Consumers pin exact versions if stability matters.
- Breaking changes go in normally while products have no external users: fix-forward in consumers, and list the change
  in `MIGRATION.md`.

## Stack

- Vue 3.5 SFCs (`<script setup lang="ts">`) · TypeScript `strict` with `noUncheckedIndexedAccess` · **Tailwind v4**
  (CSS-first, `@theme` in `src/index.css`) · `tailwind-variants` + `clsx` + `tailwind-merge` · `@floating-ui/vue` ·
  `lucide-vue-next`
- Optional peers, installed only for the entries used: `vue-router`, `@tanstack/vue-query`, `@tanstack/vue-form`,
  `@vue/test-utils`, `tailwindcss`.
- Build: Vite library mode, one entry per `exports` subpath, `vite-plugin-dts` for types · Lint: ESLint 9 flat config with
  `eslint-plugin-boundaries` · Tests: Vitest with Playwright browsers.

## Theming

- "Use theme X" / generate a brand theme: **[`THEMES.md`](./THEMES.md)** holds the token contract, the curated ids, the
  `generateTheme` seed and how to apply a theme. Its import lines still say `@wod-beta/ui`: in the Vue package they are
  `@wod-sdk-beta/fe/styles.css` and `@wod-sdk-beta/fe/themes.css` (backlog `## Docs`).
- Apply: import `@wod-sdk-beta/fe/styles.css` and `@wod-sdk-beta/fe/themes.css`, then add the class `theme-{id}` and
  `dark`. `@wod-sdk-beta/fe/themes.json` is the manifest; the engine is `@wod-sdk-beta/fe/foundation/themes`
  (OKLCH, no colour library), in `src/foundation/themes/`.
- Themes carry a `validated | candidate` status. `validated` is app-proven and safe for production; `candidate` is
  AA-proven but not yet app-validated. Prefer `validated` for real apps.
- Token layers and dark mode: `engineering/architecture/theming.md`.

## Working rules

- **Foundation cannot import domains.** ESLint enforces.
- **Presentation groups may import any sibling group.** L3 atoms and L4 molecules stay in-group when natural; L5+
  organisms compose freely across groups. The lint rule is permissive; judgment calls go to the spec.
- **Subpath exports per capability.** Consumers pull just the slice they need.
- **One component per folder.** Multiple files share the folder; never flatten.
- **Default theme out of the box.** Configure the key tokens; the rest default gracefully.
- Validate typecheck, SFC compilation, lint, format, tests, build and the packed artifact before release; before a push
  touching the package run `pnpm gate` once.
- Existing staged or unstaged work belongs to the shared sweep: preserve it and record each implementation lane.
- The convention sweep includes specifications and behaviour verification; deferring standardisation does not apply to it.

## Out of scope (deliberately deferred)

- No CHANGELOG. Git log is the changelog.
- No PR review. Push to main.
- No graduation/distill rule yet. Beta-forever until the platform layer matures.

## Legacy React package

`@wod-beta/ui` (React 19, `tsup`, Storybook, `.tsx` sources) lives in `engineering/codebase/wod-front-beta-sdk/`. It is
no longer the SDK: no new work goes there, and it stays only for the four products that still depend on it:
`tbs.frontend-services/apps/studio`, `museums-gallery.frontend-services/apps/web-react`,
`transcript-forge.frontend-services/apps/web-react` and `prism.frontend-services/apps/legacy`.

- CI: `.github/workflows/release.yml` (validate, bump, publish; on a push that touches the folder, excluding its
  `apps/`) and `.github/workflows/test.yml` (vitest unit, browser and storybook on every push to `main`). The
  `.gitignore` carries one exception for its showcase `coverage/` route folder. `component-catalog.md` and
  `gen-catalog.mjs` describe it.
- Do not carry its conventions (colocated stories, `.tsx` files, `*.standard.md`) into the Vue package.
- Exit: the folder, both workflows and the `.gitignore` exception go once the last of the four migrates to Vue
  (backlog `## React package`, "Remove the React package").

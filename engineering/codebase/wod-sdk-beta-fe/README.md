# @wod-sdk-beta/fe

The WoD fe sdk: Vue 3 components, application adapters and browser capabilities.
This beta package evolves independently of React. Pin an exact version when upgrading.

## Install

The package lives on GitHub Packages (`https://npm.pkg.github.com`), which needs a token with `read:packages` even
for public packages. Map the scope in the consumer's `.npmrc`, keeping the token in the environment:

```ini
@wod-sdk-beta:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${WOD_PACKAGES_TOKEN}
```

```bash
pnpm add @wod-sdk-beta/fe vue
```

Vue is required. Install optional peers only for the entries you use:

| Entry                     | Optional peers                                                 |
| ------------------------- | -------------------------------------------------------------- |
| `/router`                 | `vue-router@^4`                                                |
| `/query`                  | `@tanstack/vue-query@^5.102.8`                                 |
| `/query/testing`          | `@tanstack/vue-query@^5.102.8`, `@vue/test-utils@^2.4.6`       |
| `/forms-engine/tanstack`  | `@tanstack/vue-form@^1`                                        |
| `/foundation/net/signalr` | `@microsoft/signalr@^10`                                       |
| `/styles.css` build       | `tailwindcss@^4.1` plus the application's Tailwind integration |

Core JavaScript entries and the house form adapter do not require these optional peers.
The manifest's `exports` map is the entry inventory; builds fail for missing source entries.

## Use

```vue
<script setup lang="ts">
import { Button } from '@wod-sdk-beta/fe/presentation/actions';
import '@wod-sdk-beta/fe/styles.css';
</script>

<template>
  <Button variant="solid" @click="save">Save</Button>
</template>
```

`styles.css` contains Tailwind 4 source directives; process it through the application's Tailwind build.
It registers the package's own utility classes, which Tailwind otherwise excludes inside `node_modules`.
`themes.css` contains generated theme tokens and `themes.json` their manifest.
Load the theme stylesheet when using a generated theme class.

`styles.css` also themes every scrollbar, on every device, and keeps it visible. Chromium and Safari draw a slim bar
with a rounded, inset thumb that follows the theme tokens (`--color-border-strong`, hover `--color-muted-foreground`)
in light and dark; Firefox draws a thin bar in the same colours. A styled bar is a classic one: its track takes its own
width beside the content (`AppShellMain` and `ScrollViewport` also reserve it with `scrollbar-gutter: stable`), so
content never sits under it, on phones as on desktops. A browser that keeps a system overlay scrollbar and ignores the
styling keeps that overlay, which fades on its own and floats over the content; the SDK does not fake a bar there
(iOS Safari and Firefox for Android are the two to confirm on a device). Opt one element out
with `class="scrollbar-native"`, or tune a subtree with `--scrollbar-size`, `--scrollbar-inset`, `--scrollbar-track`,
`--scrollbar-thumb` and `--scrollbar-thumb-hover`. The rules sit in `@layer base`, so an application's own scrollbar
CSS wins. Setting `scrollbar-width` or `scrollbar-color` on an element makes Chromium ignore the rounded style there.

Fading the thumb while idle is opt-in and off by default. `AppShellMain`, `ScrollArea`, `ScrollViewport` and
`VirtualScrollArea` take `hasAutoHideScrollbar`; a plain element takes `class="scrollbar-auto-hide"`. The thumb
fades out when nothing scrolls and returns while the pointer is over the element and while it carries `data-scrolling`.
The components set that attribute while their content scrolls; on a plain element, call `useScrollActivity(target)`
from `@wod-sdk-beta/fe/foundation/dom`, or set the attribute yourself, to bring the thumb back on touch devices, where
no pointer hovers. The track keeps its space, so the layout never shifts. The fade needs the styled bar, so it applies
wherever the bar does; `prefers-reduced-motion` makes it instant.

`platform` is the validated theme every WoD platform app shares (Wheelhouse's chalk and forest palette).
A platform app imports `themes.css` after `styles.css` and sets `class="theme-platform"` on its root, plus `dark`
for dark mode and `surface-ambient` on the page for the backdrop; the `glass` variants of `Navbar`,
`AppShellHeader`, `AppFrame` and `Card` take Wheelhouse's frame glass from it: an 86% chrome fill, a 16px blur, a
forest-tinted hairline and a top highlight.

Glass strength is a theme setting. The glass surfaces read ten custom properties, which a theme sets in its
`.theme-{id}` blocks (`Theme.glass`; the `platform` and `ocharo` themes set their frame values) and an app may set
on any subtree: `--glass-fill` (top bar, bottom bar, cards), `--glass-side-fill`, `--glass-menu-fill`, `--blur`,
`--blur-saturate`, `--glass-edge`, `--glass-highlight`, `--glass-shadow`, `--glass-bottom-shadow` (the bottom bar's,
cast upward) and `--glass-menu-shadow`. Unset, every surface keeps the SDK's own glass. Use them through the
components — `AppShellHeader variant="glass"`, `AppShellSidebar variant="glass"`, `BottomNavMenu variant="glass"`,
and `variant="glassMenu"` on `DropdownMenuContent`, `PopoverContent`, `ModalContent`, `AccountMenu` and
`AppSwitcherMenu` — or on an app's own markup through the utilities `surface-glass`, `surface-glass-side`,
`surface-glass-menu`, `border-glass-edge`, `shadow-(--glass-shadow)`, `shadow-(--glass-bottom-shadow)` and
`shadow-(--glass-menu-shadow)`. The glass styles never blur and set no border colour: each is a translucent fill, the
opaque card (popover for menus) under `prefers-reduced-transparency`; the `--glass-edge` colour is `border-glass-edge`,
added beside one. Add `surface-blur` (`SurfaceBlur.Default`, the theme's `--blur` and `--blur-saturate`) for the
backdrop blur, and `surface-blur-{xs,sm,md,lg,xl,2xl,3xl}` for a step of Tailwind's `--blur-*` scale. Read the names by
member: `SurfaceStyle` and `SurfaceBlur`.

Two styles sit beside the glass materials, for a surface over a photo or a video, each a utility that stands on its
own: `surface-frost` (a light fill and a 1px light edge, white text) and `surface-tint` (a light wash and edge over a
dark shade, white text); neither blurs. Any element may take them; `InertPill variant="tint"` / `"frost"` and
`SurfaceLayout variant="tint"` / `"frost"` only pick them. An app tunes them as any CSS colour, on `:root` or on any
subtree, with seven custom properties: `--frost-fill` (default `frost-20`, white at 20%), `--frost-edge` (`frost-40`),
`--frost-text` (`#fff`), `--tint-shade` (`shade-40`, black at 40%), `--tint-wash` (`frost-20`), `--tint-edge`
(`frost-40`) and `--tint-text` (`#fff`), as in `:root { --tint-shade: rgb(0 0 0 / 60%); }`; `border-dashed` and
`border-dotted` still set the line style.

The defaults are palette steps: `--color-frost-{0,5,…,100}` (white) and `--color-shade-{0,5,…,100}` (black), 21 steps
each, every 5 from 0 to 100, as `bg-frost-20`, `border-frost-40`, `from-shade-80` and `text-frost-80`. Each step is its
base mixed with transparent (`0` is transparent, `100` the opaque base), and the base is a knob: `--frost-color`
(default `#fff`) and `--shade-color` (default `#000`) on `:root` or on any subtree re-tint every step below it, the
style defaults included.

`AppFrame` (`@wod-sdk-beta/fe/presentation/layout`) is the frame every app shares: a 56px bar with the brand or app
switcher and a `VersionPill` above the sidebar, the sidebar toggle, the trail, the app's own bar controls and the
`AccountMenu`; a sidebar that collapses to an icon rail and is remembered; and the page column. Its dimensions are
four custom properties in `styles.css`, the same in every theme, so moving between two apps never moves the bar:
`--frame-bar-height` (56px), `--frame-sidebar-width` (248px), `--frame-rail-width` (64px) and `--frame-content-max`
(1536px). An app passes its brand, navigation, app list and slots; `useRunningVersion`
(`@wod-sdk-beta/fe/foundation/net`) feeds the badge the release the host serves, so a tab left open offers a reload
after a deployment.

```vue
<AppFrame :version="appVersion" :running-version="runningVersion" :trail="crumbs" :account="account">
  <template #brand="{ isRail }"><RouterLink to="/">…</RouterLink></template>
  <template #nav="{ isRail }"><SidebarMenu :is-collapsed="isRail">…</SidebarMenu></template>
  <RouterView />
</AppFrame>
```

The root exports presentation components and the `styles`, `dom`, `optionals`, `state`, `numbers`, `json`, `icons`, `primitives`, `themes`,
`color` and `emoji` namespaces. Dedicated subpaths expose application adapters:

```ts
import { createAppRouter } from '@wod-sdk-beta/fe/router';
import { queryPlugin, useAppQuery } from '@wod-sdk-beta/fe/query';
import { useAppForm } from '@wod-sdk-beta/fe/forms-engine/house';
import { THEMES } from '@wod-sdk-beta/fe/foundation/themes';
```

Use capability names `/foundation/formatters`, `/foundation/channels`, `/foundation/history`
and `/foundation/validators`. The retired `format`, `sync`, `undo` and `validation` entries are absent.

## Exact numbers and JSON

`foundation/numbers` exposes the immutable `ExactNumber` value/factory. Create values from decimal text
or `bigint`; native safe integers have an explicit factory. Native floating-point inputs cannot recover
precision already lost. Operations return the SDK `Result`:

```ts
import { ExactNumber, NumberRounding } from '@wod-sdk-beta/fe/foundation/numbers';
import { LosslessJson } from '@wod-sdk-beta/fe/foundation/json';
import { createApiClient } from '@wod-sdk-beta/fe/foundation/http';

const left = ExactNumber.parse('0.1');
const right = ExactNumber.parse('0.2');
if (left.ok && right.ok) {
  const sum = left.value.add(right.value);
  if (sum.ok) console.log(sum.value.toString()); // '0.3'
}

const api = createApiClient({ json: LosslessJson });
```

The explicit HTTP codec handles incoming and outgoing numeric tokens without native JSON conversion.
All decoded JSON numbers are `ExactNumber`, including small integers; endpoint decoders validate their
shape and deliberately convert fields that need native integers. Existing clients retain their native
JSON behavior until configured with this codec. FormData bypasses JSON encoding.

Addition, subtraction, multiplication and truncating remainder are exact within the documented resource
budget. Division and rounding require `{ decimalPlaces, rounding: NumberRounding.HalfEven }` (or another
explicit mode). Use `equals`/`compare` for numeric comparison. JavaScript operators, `Math`, native
`JSON.stringify` and identity comparison do not implement custom numeric arithmetic. Numeric/default
coercion and native JSON serialization throw instead of silently approximating; `toApproximateNumber`
is the explicitly lossy conversion. Powers, roots and transcendental functions are not this API's scope.

`LosslessJson` preserves numeric token spelling on parse/write, including exponent notation and negative
zero. Arithmetic produces normalized tokens. It preserves ordinary strings and own object keys, rejects
duplicate decoded keys, and builds null-prototype records. Encoding rejects unsupported custom instances,
accessors, sparse arrays, circular references and native non-integer numbers instead of guessing or dropping
data. Encode domain values such as dates explicitly. `NumberLimits` and `JsonLimits` document centralized
resource budgets; exceeding them returns a failure rather than rounding, wrapping or truncating a value.

## Cookie sessions and write advisories

The backend SDK's SPA antiforgery issues a readable `XSRF-TOKEN` cookie; the client echoes it on unsafe
requests. A token issued before a sign-in or sign-out is refreshed once through `refreshPath`, then retried.
Writes that return `ApiResponse<T>.Ok(data, warnings)` decode with `decodeWarned` and `unwrap: false`:

```ts
import { createApiClient, decodeWarned, wodEnvelope } from '@wod-sdk-beta/fe/foundation/http';

const api = createApiClient({
  envelope: wodEnvelope,
  credentials: 'same-origin',
  antiforgery: { refreshPath: '/api/runtime-config' },
});
const saved = await api.post('/api/codes', { body, unwrap: false, decode: decodeWarned(decodeCode) });
// saved.value → { data, warnings: [{ property, message, code, severity }] }
```

## Architecture

| Layer                | Responsibility                                                     |
| -------------------- | ------------------------------------------------------------------ |
| `foundation/*`       | Primitives, infrastructure and browser capabilities                |
| `domain/*`           | Color and emoji models and operations                              |
| `presentation/*`     | Actions, display, feedback, forms, layout, navigation and overlays |
| Application adapters | Router, query, auth, feedback, reporting, forms, flags             |

ESLint enforces dependency direction. Foundation cannot import higher layers.
Application adapters have separate entries to scope optional vendor dependencies.

## Compatibility and verification

The package ships ESM and TypeScript declarations. Consumer checks use strict TypeScript with
`moduleResolution: Bundler` and `skipLibCheck: false`. CommonJS consumption is unsupported.

The sweep's local compatibility baseline is Node 20.10.0, Vue 3.5.41, TypeScript 5.9.3,
Vite 6.4.3, Tailwind 4.3.3 and Playwright 1.62.1. Optional-adapter checks use
Vue Router 4.6.4, Vue Query 5.102.8 and Vue Form 1.33.5. These are tested versions,
not evidence that every version accepted by a dependency range was tested.

Tests distinguish DOM-free imports, Node server rendering, happy-dom interaction and real Chromium behavior.
Chromium runs in ordinary and forced-colors modes. This does not establish hydration, browser or
assistive-technology coverage for every component.

Browser APIs remain subject to secure contexts, permissions and user activation. Read typed outcomes.
Give `LocaleProvider` the same request locale on server and client; its fallback is `en-US`.
Apply browser preferences explicitly after hydration.

## Develop

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm check:package
pnpm check:package --install
```

`typecheck` runs `vue-tsc`, the capability import/cycle check and actual SFC compilation.
`check:package` validates the tarball's exports, runtime imports and strict public types in isolated core
and optional-adapter consumers. `--install` additionally installs the tarball and peers into a fresh npm project.
`--output /absolute/path/package.tgz` retains the exact verified artifact.

Tests live under `tests/`; examples live under `apps/`.
`pnpm playground` starts the playground; `pnpm dev` watches the library build.
Playground source aliases derive from the same public export manifest as the library build.

## Release

The repository's `release-fe` workflow validates, bumps the beta patch version, builds, checks the packed
consumer and publishes that verified tarball. Tags use `fe-v`. React is parked.

The package was published as `ui-vue` through `0.0.17` (tags `ui-vue-v*`) and as `fe` in the previous npm scope
through `0.0.87`; `@wod-beta/fe` on npmjs held `0.0.88`. `@wod-sdk-beta/fe` on GitHub Packages continues the same
`0.0.y` sequence from `0.0.89`; the workflow publishes with its own `GITHUB_TOKEN` (`packages: write`), no stored secret.

## License

MIT

## Public runtime support matrix

The manifest has **83 export keys**: 76 JavaScript entries and seven asset/metadata entries; the matrix below has one row for each. Public paths below are relative to `@wod-sdk-beta/fe`; `.` means the package root. The package gate imports/types **71 JavaScript entries without optional adapter peers**, then all **76 with the selected peers installed**, in Node without DOM globals. Those are import/declaration checks: they do not invoke every browser operation or prove component server rendering. The final release artifact must rerun `check:package` after source changes.

Verified baseline: Node **20.10.0**, Vue **3.5.41**, TypeScript **5.9.3**, ES2022 ESM build output, and Chromium **151.0.7922.34** with Playwright **1.62.1**. Chromium normal/forced-colors checks pass **30 tests across six project files**. Firefox and WebKit behavior is unverified; **no broader browser minimum is verified**. ES2022 is a compilation target, not evidence of browser API/CSS availability. Peer ranges describe install compatibility, not an assertion that every allowed version was tested. Optional adapters' tested versions appear above.

Server evidence labels: **fixtures** means only the named suite's concrete render cases, **import only** means no entry-wide server-render claim, and **asset** is not a JavaScript runtime entry. Pure operations can run in Node when their listed platform inputs exist; Vue hooks require their documented owning scope. Browser methods remain conditional on API presence, permission, secure context, user activation and host policy. Their declared Result/state/error contract governs unavailable APIs; this table does not turn every method into the same fallback.

| Public subpath                 | Server/render evidence                                                             | Runtime requirements when used                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `.`                            | import only                                                                        | Union of re-exported core/presentation requirements; no optional adapter peers            |
| `./foundation/state`           | import only                                                                        | Vue scope/reactivity; caller-owned state                                                  |
| `./foundation/hooks`           | import only                                                                        | Vue scope; the visit invitation also uses timers, page visibility and a storage broker    |
| `./foundation/sync`            | import only                                                                        | Promises, timers and AbortSignal; caller-supplied save transport                          |
| `./foundation/icons`           | fixtures: corresponding foundation `*.ssr.test.ts`                                 | Vue + SVG; Lucide dependency                                                              |
| `./foundation/primitives`      | fixtures: corresponding foundation `*.ssr.test.ts`                                 | Mounted DOM; focus/events/Teleport; observer/positioning APIs per primitive               |
| `./foundation/themes`          | import only                                                                        | Theme data is pure; applying a theme needs a DOM root and shipped CSS                     |
| `./foundation/http`            | import only                                                                        | Fetch, Headers, Request/Response, AbortController; caller supplies origin/auth            |
| `./foundation/results`         | import only                                                                        | No browser API                                                                            |
| `./foundation/storage`         | import only                                                                        | Memory storage or selected Storage API; persistence is caller-owned                       |
| `./foundation/resilience`      | import only                                                                        | Timers/AbortSignal when retry/timeout operations run                                      |
| `./foundation/identifiers`     | import only                                                                        | Crypto/random source for generated identifiers                                            |
| `./foundation/i18n`            | locale render/hydration probe only; other exports import only                      | Intl; explicit request locale for deterministic first render                              |
| `./foundation/i18n/messages/ru` | import only                                                                        | No browser API; the Russian words of the SDK components                                   |
| `./foundation/i18n/messages/uz` | import only                                                                        | No browser API; the Uzbek words of the SDK components                                     |
| `./foundation/config`          | import only                                                                        | Caller-supplied configuration sources                                                     |
| `./foundation/shortcuts`       | import only                                                                        | Mounted event target and keyboard events                                                  |
| `./foundation/formatters`      | import only                                                                        | Intl for localized formatters                                                             |
| `./foundation/files`           | import only                                                                        | File/Blob and URL/FileReader/browser download APIs for selected operations                |
| `./foundation/commands`        | import only                                                                        | Vue scope and caller command handlers; keyboard binding needs DOM                         |
| `./foundation/errors`          | import only                                                                        | No browser API for classification                                                         |
| `./foundation/share`           | import only                                                                        | Web Share or selected clipboard fallback; activation/permission policy                    |
| `./foundation/logger`          | import only                                                                        | Caller log sink; console sink uses host console                                           |
| `./foundation/device`          | import only                                                                        | Browser preference/device APIs when observed; server fallback is operation-specific       |
| `./foundation/uploads`         | import only                                                                        | Caller upload transport; File/Blob and AbortSignal                                        |
| `./foundation/gestures`        | import only                                                                        | Mounted DOM, Pointer/Touch events and geometry                                            |
| `./foundation/selection`       | import only                                                                        | Vue state; DOM only when consumer binds interactions                                      |
| `./foundation/animation`       | import only                                                                        | DOM geometry + Web Animations when animation runs; reduced-motion preference              |
| `./foundation/virtualization`  | import only                                                                        | Mounted scroll container and geometry/ResizeObserver                                      |
| `./foundation/observers`       | import only                                                                        | Selected IntersectionObserver/ResizeObserver/MutationObserver; mounted target             |
| `./foundation/channels`        | import only                                                                        | BroadcastChannel or configured channel backend; owned cleanup/timers                      |
| `./foundation/screen`          | import only                                                                        | Selected Fullscreen/Wake Lock/orientation API; activation/secure-context policy           |
| `./foundation/geolocation`     | import only                                                                        | Geolocation; secure context and permission                                                |
| `./foundation/async`           | import only                                                                        | Promises, timers and AbortSignal; no DOM requirement for pure coordination                |
| `./foundation/history`         | import only                                                                        | Caller-owned undo state; shortcut binding needs DOM                                       |
| `./foundation/clipboard`       | import only                                                                        | Clipboard API or selected fallback; permissions/activation may apply                      |
| `./foundation/collections`     | import only                                                                        | No browser API                                                                            |
| `./foundation/datetime`        | import only                                                                        | Imported temporal-polyfill implementation; no global installation                         |
| `./foundation/validators`      | import only                                                                        | No browser API for native schemas; caller Standard Schema may add requirements            |
| `./foundation/phone`           | import only                                                                        | No browser API for formatting and parsing                                                 |
| `./foundation/net`             | import only                                                                        | EventSource/WebSocket for connections; timers, online events and caller polling transport |
| `./foundation/net/signalr`     | import only                                                                        | @microsoft/signalr peer; a hub server, WebSocket or fetch and timers once connected       |
| `./foundation/oauth`           | import only                                                                        | Mounted DOM + Google Identity script/network; CSP and provider configuration              |
| `./foundation/system`          | fixtures: `tests/unit/foundation/system/UseSystemStatus.ssr.test.ts`              | Fetch and AbortSignal; a backend that answers the status route                            |
| `./flags`                      | fixtures: `tests/unit/providers/Providers.ssr.test.ts` (registered cases only)     | Caller-owned provider/flag source                                                         |
| `./domain/color`               | import only                                                                        | No browser API for color math                                                             |
| `./domain/emoji`               | import only                                                                        | No browser API for emoji data/search                                                      |
| `./domain/aiBrands`            | fixtures: `tests/unit/domain/aiBrands/AiBrandMark.ssr.test.ts`                     | Vue + inline SVG; the brand name helpers need no browser API                              |
| `./domain/maps`                | fixtures: `tests/unit/domain/maps/MapLinks.ssr.test.ts`                            | Vue + links that open a map provider; the URL builder needs no browser API                |
| `./domain/imageEditing`        | import only                                                                        | No browser API for recipe types and arithmetic                                            |
| `./presentation/actions`       | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/display`       | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/feedback`      | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/feedback/toast-host` | import only                                                                        | Vue + mounted DOM and timers; its stylesheet or `./styles.css`                            |
| `./presentation/forms`         | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/forms/point-input` | import only                                                                        | Vue + mounted DOM, Pointer events and geometry; its stylesheet or `./styles.css`          |
| `./presentation/layout`        | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/nav`           | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/overlays`      | fixtures: corresponding `tests/unit/presentation/*/*.ssr.test.ts`                  | Vue + DOM for interaction; per-component API requirements; shipped styles                 |
| `./presentation/overlays/tour-popover` | import only                                                                        | Vue + mounted DOM, focus and positioning; shipped styles                                  |
| `./router`                     | ProgressProvider SSR fixture only; router lifecycle is not covered by that fixture | vue-router peer; browser history requires DOM, server callers use memory history          |
| `./router/hooks`               | import only                                                                        | No vue-router; Vue scope, and mounted DOM for the hooks that read the address             |
| `./query`                      | import only                                                                        | @tanstack/vue-query peer; per-app/request QueryClient and caller fetch transport          |
| `./query/testing`              | import only                                                                        | @tanstack/vue-query + @vue/test-utils peers; DOM for mounting helpers                     |
| `./testing`                    | import only                                                                        | Vue; a DOM for the option picker and the observer stub; no test runner                    |
| `./auth`                       | fixtures: `tests/unit/providers/Providers.ssr.test.ts` (registered cases only)     | Per-app strategy/bridge; browser storage/redirect operations are strategy-specific        |
| `./feedback`                   | import only                                                                        | Vue provider/host; mounted DOM for rendered notices                                       |
| `./reporting`                  | import only                                                                        | Caller-owned sink/ingest; click, error and page capture require DOM; screenshot app-owned |
| `./forms-engine`               | import only                                                                        | Vue + Standard Schema contract; focus helpers require DOM                                 |
| `./forms-engine/house`         | import only                                                                        | Vue-owned form scope; transport signal handled by caller                                  |
| `./forms-engine/tanstack`      | import only                                                                        | @tanstack/vue-form peer; Vue-owned form scope and caller transport                        |
| `./styles.css`                 | asset                                                                              | Bundler/CSS import; package source scanning and app theme composition                     |
| `./presentation/forms/point-input/styles.css` | asset                                                                              | Tailwind scans the point input alone; the app supplies the theme tokens                   |
| `./presentation/overlays/modal/styles.css` | asset                                                                              | Plain CSS of the modal layers, for an app without Tailwind scanning the package           |
| `./presentation/feedback/toast-host/styles.css` | asset                                                                              | Tailwind scans the toast host alone; the app supplies the theme tokens                    |
| `./themes.css`                 | asset                                                                              | CSS theme tokens; apply the selected theme on an app-owned root                           |
| `./themes.json`                | asset                                                                              | JSON consumer; no browser runtime                                                         |
| `./package.json`               | asset                                                                              | Package metadata reader; no browser runtime                                               |
| `./foundation/styles`          | import only                                                                        | Class/variant utilities are pure; applied appearance needs shipped CSS                    |
| `./foundation/dom`             | import only                                                                        | Most operations need a mounted DOM target; pure normalization has no DOM requirement      |
| `./foundation/optionals`       | import only                                                                        | No browser API                                                                            |
| `./foundation/numbers`         | pure numeric operations                                                            | Exact-value methods; explicit precision and rounding for division; no browser API          |
| `./foundation/json`            | pure parsing and encoding                                                          | Lossless numeric tokens; explicit resource budgets; no browser API                         |

### SSR, hydration and ownership limits

Node SSR fixtures create a fresh Vue app and call `renderToString` without DOM globals (`tests/support/Smoke.ts`). A successful fixture proves its selected props/slot/provider setup, not every branch, Teleport hydration or full request-resource cleanup. A separate locale probe checks two independent roots, provider replacement and deterministic happy-dom hydration even when browser language differs. No package-wide hydration guarantee is made. Portal/Teleport content requires the app's supported server/client composition; modal and focus behavior is accepted through browser tests, not Node render output.

Create mutable auth bridges, query clients, form engines, stores and buses per app/request. Share only immutable data or non-user formatting caches. Server code must explicitly release any resources it starts; client unmount hooks do not run after server rendering. Provider smoke tests do not establish that every arbitrary adapter supplied by a caller disposes correctly.

Focused lifecycle evidence includes auth strategy replacement/unmount and stale sign-in/out, query-client isolation and stale lazy-query reset/disposal, form reset/cancel/session invalidation, and locale root isolation. Passing real-browser focus-scope tests cover nested/portalled layers, owner documents, inert restoration and dismissal cleanup in ordinary and forced-colors Chromium. Representative public root-ref tests exercise native focus/measurement and unmount lifetime under happy-dom. This evidence does not establish geometry or keyboard acceptance for every component or browser.

`foundation/datetime` imports its declared Temporal implementation locally; it does not patch a global prototype. Apps using native Temporal elsewhere own that global/runtime policy. Feature-specific API availability must be checked at the operation boundary, even on the tested Chromium baseline. Stylesheet support and forced-colors/reduced-motion behavior are separate from JavaScript import support.

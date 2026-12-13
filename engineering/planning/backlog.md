# wod-sdk-beta.fe — Backlog

*Last updated: 2026-12-13*

Pull from the top of each group. [`version-track/`](version-track/) records implementation history.

## Features

| Feature | State | Spec |
|---|---|---|
| Vue 3 package | shipped v0.1 | — |
| HTTP client | shipped v0.1 | — |
| Pagination contracts | shipped v0.1 | [pagination-model.md](../architecture/analysis/pagination-model.md) |
| Data queries and optimistic mutations | shipped v0.1 | — |
| Auth sessions | shipped v0.1 | — |
| Google identity (Vue) | shipped v0.1 | — |
| Routing | shipped v0.1 | — |
| Forms engine | shipped v0.1 | [forms-engine.md](../architecture/analysis/forms-engine.md) |
| Validators and validation messages | shipped v0.1 | — |
| Typed config | shipped v0.1 | — |
| Feedback bus | shipped v0.1 | [FeedbackBus.spec.md](../codebase/wod-sdk-beta-fe/src/feedback/FeedbackBus.spec.md) |
| Toast notifications | shipped v0.1 | [toast-notifications.md](../architecture/analysis/toast-notifications.md) |
| Incident reporting (Vue) | shipped v0.1 | — |
| Analytics | removed in F5 P2 (no consumer) | — |
| Feature flags | shipped v0.1 | — |
| Theming | shipped v0.1 | [theming.md](../architecture/theming.md) |
| Shell presets (Vue) | shipped v0.1 | — |
| App frame (Vue) | shipped v0.1; Ocharo adoption pending | [app-frame-completeness.md](../architecture/analysis/app-frame-completeness.md) · [migration](../architecture/app-frame-migration.md) |
| Localization | shipped v0.1 | — |
| Formatters | shipped v0.1 | — |
| Exact numbers and lossless JSON (Vue) | shipped v0.1 | — |
| Results (Vue) | shipped v0.1 | — |
| Errors | shipped v0.1 | — |
| Logger | shipped v0.1 | — |
| Resilience | shipped v0.1 | — |
| Async primitives | shipped v0.1 | — |
| Storage and autosave | shipped v0.1 | — |
| IndexedDB | removed in F5 P2 (no consumer) | — |
| Cross-tab sync | shipped v0.1 | — |
| Streaming network | shipped v0.1 | — |
| Workers | removed in F5 P2 (no consumer) | — |
| Files | shipped v0.1 | — |
| Upload queue | shipped v0.1 | — |
| Clipboard | shipped v0.1 | — |
| Share | shipped v0.1 | — |
| Keyboard shortcuts | shipped v0.1 | — |
| Commands | shipped v0.1 | — |
| Undo history | shipped v0.1 | — |
| Collections | shipped v0.1 | — |
| Date and time | shipped v0.1 | — |
| Identifiers | shipped v0.1 | [guid-type.md](../architecture/analysis/guid-type.md) |
| Crypto | removed in F5 P2 (no consumer) | — |
| Selection, sort and filter | shipped v0.1 | — |
| Virtualization | shipped v0.1 | — |
| Observers | shipped v0.1 | — |
| Gestures | shipped v0.1 | — |
| Animation and FLIP | shipped v0.1 | — |
| Device capabilities | shipped v0.1 | — |
| Screen control | shipped v0.1 | — |
| OS notifications | removed in F5 P2 (no consumer) | — |
| Media capture | removed in F5 P2 (no consumer) | — |
| Speech | removed in F5 P2 (no consumer) | — |
| Geolocation | shipped v0.1 | — |
| Icons | shipped v0.1 | — |
| Headless primitives | shipped v0.1 | — |
| Hooks and utilities | shipped v0.1 | — |
| Color and emoji domain | shipped v0.1 | — |
| Action components | shipped v0.1 | — |
| Display components | shipped v0.1 | — |
| Feedback components | shipped v0.1 | [NotificationCenterGroup.spec.md](../codebase/wod-sdk-beta-fe/src/presentation/display/notificationCenterGroup/NotificationCenterGroup.spec.md) |
| Form components | shipped v0.1 | — |
| Image editing intent (Vue) | implemented; release verification pending | [Vector map](../architecture/analysis/image-editing-vector.md) |
| Layout components | shipped v0.1 | — |
| Navigation components | shipped v0.1 | — |
| Overlay components | shipped v0.1 | — |
| Global state module | planned | — |
| In-app devtools panel | planned | — |

## Specced next

ChatGPT builds these in the pull order of wod-ws `system/sessions/events-integration/tasks/tasks.md`; each row's spec is its id in the named file there. Delete a row when it ships, with any older row it covers.

| Item | Type | Notes |
|---|---|---|

## Notifications

[Design and SDK registration](../architecture/analysis/toast-notifications.md) · shipped work: v0.1 Iteration 25.
Released in `0.0.50`.

### Next

Product evidence (2026-11-17 scan): every product mounts `FeedbackToastHost` and publishes through `notify`; none
mounts the notification center, calls `toastHost` directly (apart from med-text-fab on the pre-rename package) or
renders on the server. Each product's re-pin is that product's backlog item; [MIGRATION.md](../codebase/wod-sdk-beta-fe/MIGRATION.md)
lists what a re-pin changes.

| Item | Type | Notes |
|---|---|---|
| Review the overhaul in the lab | product | Replay every capability at desktop, tablet and phone with keyboard, touch, reduced motion, reduced transparency and a screen reader. Settle the defaults: pause bypass, glass surface, timer display, group motion. |
| Coalesce repeated identical notices | feature | Count repeats of the same tone and title inside a short window (×3) instead of stacking, for query-error bursts without a group key. Evidence: two product consoles map each failed query to its own error notice. |

### Later

| Item | Type | Notes |
|---|---|---|
| One toast store per app and bus | engineering | Today one module-level `toastHost` serves every `ToastHost`, and `FeedbackToastHost` forwards its own `bus` into it: notices can leak across SSR requests and a second host renders every toast twice. Move the store to a `*Bus` seam beside `src/feedback/`, publish only through `useToastHost()`, and warn on a second renderer per scope. |
| Align the notifications slice with conventions — design items | engineering | The 24 design findings of the 2026-11-17 audit left after the mechanical pass: `TransitionGroup` → `Presence` / `AnimatedLayout`, `onBeforeUpdate` → pre-flush `watch`, `OverlayPositionExtensions` for edge reads, `ToastEntryExtensions`, a `tv()` `ToastHostStyles`, a shared node renderer, part names, a bus-free `NotificationCenterGroup` with a `row` slot, value sources for the pause choices and the lab's scenarios. |
| Group History entries by their key | feature | Collapse entries sharing a `group.key` under one History row with a count and a disclosure; keep per-entry actions, unread state and Delete. No product mounts the notification center yet. |
| Persist History through `/storage` | feature | An opt-in adapter that stores safe copy and resource references per account scope, restores through `initialRetained`, and lets the product rebind actions when rendering. Clears on sign-out and account switch. Nearest need: Wheelhouse's durable post-rollout notice. |
| Sync pause and read state across tabs | feature | Share the pop-up pause and read marks over `foundation/channels` so another tab of the same scope agrees. No product evidence yet. |
| Bridge urgent notices to OS notifications in hidden tabs | feature | Opt-in, permission-gated through `foundation/notifications` (removed in F5 P2; restore first); only priorities at or above a threshold, deduped by notice id. No product evidence yet. |
| Host the Vue lab on the platform | engineering | Serve the built playground as a platform dev service and verify the Toast Motion Lab route. |

## Vue

| Item | Type | Notes |
|---|---|---|
| Add focused tests to parts covered only by the render smoke | engineering | 223 SFCs lacked one at the 2026-09-28 scan; re-measure first |
| Sweep the remaining small convention breaches | engineering | `Avatar`'s 68 raw palette classes, 4 inline `defineProps<{…}>`; re-measure the rest |
| Remove the one-release deprecated prop aliases | engineering | `isDisabled`/`isReadOnly`/`isRequired` (S1), the `is`/`has`/`can`/`show` boolean renames (S8), the toast `showProgress`/`progress`; 109 files still carry `@deprecated … removed next release`; keep `BooleanPropNames.test.ts` |
| Ability to show severity glyphs on `Alert`, `Callout` and `Banner` | feature | reuse `SeverityIcons` + `SeverityIconClasses` from `foundation/icons`, as `Toast` and `NotificationCenterGroupItem` do |
| Ability to make the node editor read-only as a whole | feature | whole-control read-only API and Field adoption |
| Give the remaining controls the read-only look and a role that allows their state | feature | `ImageEditor`, `ImageCropEditor`, `RecurrenceEditor` and `AddressEditor` lock their parts like a disabled control; `TransferPicker`, `OptionTilePicker`, `ToggleGroup`, `ReactionPicker`, `ChatComposerInput` and `PointControl` take no `isReadOnly`; `CheckboxInput`, `SwitchInput`, `SliderInput`, `KnobInput` and the colour sliders block changes with `aria-readonly` but keep the editable look. The shared pieces are `ReadOnlyLook`, `useReadOnlyHint` and the `readonly:` variant |
| Ability to set the calendar week start per locale | feature | — |
| Ability to edit exact numbers in data grid cells | feature | `ExactNumberInput` is the only lossless editing surface today |
| Ability to page or virtualize very large diffs | feature | the diff viewer is quadratic in time with eager DOM rendering |
| Accept `smart-qr` and custom-theme visuals during the ForeverPin migration | product | the SDK's visual acceptance happens in the product |
| Optimize the playground, sandboxes and theme apps | engineering | after the ForeverPin migration |
| Merge the cancellation and retry helpers into one kit in `async/` | engineering | FE1-18: `http/CreateApiClient.ts` `wait` resolves on abort into a typed `cancelled` outcome, while `async/Retry.ts` and `uploads/UploadQueue.ts` sleep and reject with `AbortError`. The copies differ on purpose: merging changes one side's outcome type for no gain a consumer sees. Closed for the fe audit (F5 D22) |
| Give overlays one `OverlayStack` per document and one `useHoverIntent` | engineering | FE1-31 + FE2-13: three independent stacks (`DismissableLayer.vue`, `FocusScopeRegistry.ts`, `UseScrollLock.ts`), with `useEscape` / `useOutsideClick` used by Tooltip, HoverCard, HeatmapCalendarGrid and SpeedDialGroup; hover intent written three ways (`HoverCard.vue:35-38,66-67` own delays, `HeatmapCalendarGrid.vue:520` own `role="tooltip"`, native `title` at `YearView.vue:186,209,222`, `MonthView.vue:429`, `NotificationCenterGroup.vue:295,305`; lines at `32dcffa1`). M, touches every overlay, no product hits it; F3b already shares the overlay root |
| Build Accordion on Collapsible | engineering | FE2-22: `AccordionGroupContent.vue:10-13` imports nothing from `collapsibleGroup`, so disclosure is written twice plus a third trigger. M, no product consumer |
| Share parts across the timeline, conversation, time-grid and badge families | engineering | FE2-23: the four display families share no parts. L, no product consumer |
| Give the layout primitives one gap scale with a `cards` preset | engineering | FE3-17: each layout primitive carries its own gap scale. M and breaking (Masonry), 2 product users |
| Nudge the `smart-qr` theme tokens to AA and check its dark mode | product | 2026-08 handoff: marked `validated` after a light-mode look, but 11 fg/bg pairs missed auto-AA (light `subtle`/`muted`/`accent`, dark `primary`, the inherited tone families) in the React copy `foundation/themes/validated.ts`; re-check the Vue copy in `foundation/themes/constants/Authored.ts` first, then keep it `validated` |
| Promote standout `candidate` themes to `validated` | product | after each is eyeballed in an app; lifecycle in `THEMES.md` |

### Removed in F5 P3

Single exports with no consumer (checked across the workbench, identity's frontend and the SDK's own source). Restore on a product's request; each path is relative to `engineering/codebase/wod-sdk-beta-fe/`, then add the barrel export back.

| Item | Type | Notes |
|---|---|---|
| `useFocusTrap` | removed | removed in F5 P3; `FocusScope` is the trap; restore with `git checkout 84cf3a7c -- src/foundation/dom/hooks/UseFocusTrap.ts` |
| `useClipboardCopy` | removed | removed in F5 P3; duplicated `useClipboard`; restore with `git checkout 84cf3a7c -- src/foundation/clipboard/hooks/UseClipboardCopy.ts` |
| `usePasteHandler` and `getPasteItems` | removed | removed in F5 P3; restore with `git checkout 84cf3a7c -- src/foundation/clipboard/hooks/UsePasteHandler.ts src/foundation/clipboard/PasteItems.ts` |
| `createVersionedStore` | removed | removed in F5 P3; restore with `git checkout 84cf3a7c -- src/foundation/storage/VersionedStore.ts` |
| `foundation/storage/zustand` (`brokerPersistStorage`) | removed | removed in F5 P3; the package never depended on zustand; restore with `git checkout 84cf3a7c -- src/foundation/storage/adapters/zustand`, then the `package.json` export |
| `useDisclosure` | removed | removed in F5 P3; restore with `git checkout 84cf3a7c -- src/foundation/state/hooks/UseDisclosure.ts` |
| `useBroadcastState` | removed | removed in F5 P3; `useSyncChannel` stays; restore with `git checkout 84cf3a7c -- src/foundation/channels/hooks/UseBroadcastState.ts` |
| `useInView` and `useVisibility` | removed | removed in F5 P3; `useIntersectionObserver` stays the primitive; restore with `git checkout 84cf3a7c -- src/foundation/observers/hooks/UseInView.ts src/foundation/observers/hooks/UseVisibility.ts src/foundation/observers/VisibilitySteps.ts` |
| `useSwipe` and `usePinch` | removed | removed in F5 P3 (gestures LATER); `useDrag`, `useLongPress` and `GestureMath` stay; restore with `git checkout 84cf3a7c -- src/foundation/gestures/hooks/UseSwipe.ts src/foundation/gestures/hooks/UsePinch.ts` |

## Product-reported gaps

| Item | Type | Notes |
|---|---|---|
| Fix the TanStack form adapter skipping blur and change validation | fix | Identity 2026-11-01: the facade mounts no TanStack field instances and `validateField` was a no-op, so only submit and `validate()` filled errors. Done for blur and change (F2c P4); open: its `validateOnMount` still leaves `isValid` true. The house adapter does both; the display gating landed in both |
| Fix `useAppQuery` refetching a shared key with another view's argument | fix | Wheelhouse 2026-11-01: a getter-reading `queryFn` runs with the options of the observer that set them last, so a refetch read `targets//state` (404) once the deploy dialog's argument went null. Wheelhouse's `useEndpointQuery` (`bootstrap/query.ts`) binds the fetcher per key; move that into `useAppQuery` and drop the helper. `useServiceLogs`, `useProductBranches`, `useProductCommits`, `useDeploymentOutcome` and `useDeploySettings` share the shape |
| Split bignumber.js off the `foundation/http` error path | engineering | Wheelhouse 2026-10-30: 89 kB stays in the console's first load because http error parsing reaches `ExactNumber` through the validator messages; a source change, since `0.0.36` already emits one file per module |
| Fix `useDrag` capturing on press | fix | ListingShelf: taps on controls inside never click. `usePinch` shared the fault and was removed in F5 P3 |
| Fix `@vue-ignore` props breaking `strictTemplates` | fix | ListingShelf, Haven (strict-template-friendly components) |
| Fix `SelectPicker` dropping `class` | fix | ListingShelf; `0.0.13` added `isFullWidth` and `width` |
| Fix `SliderInput` lacking `step` and emitting strings | fix | PbnStudio |
| Verify `Button` types `onClick` and fires `@press` | fix | Arcade, Hijinx on `0.0.7`; `onClick` typing landed in `0.0.8` |
| Replace `lucide-vue-next` | engineering | Haven; the package depends on it too |
| Ability to follow the system colour scheme | done | ListingShelf, Hijinx (theme-mode helper): `ColorModeProvider` follows the OS with `defaultMode="system"` and `followSystem()`, and a stored `system` survives reloads; closed in F5 P7, which also moved its storage onto the broker and made it follow other tabs |
| Ability to set page titles and map routes to typed props | feature | ListingShelf |
| Ability to update the query cache by key prefix | feature | ListingShelf |
| Ability to show a word-level diff | feature | ListingShelf |
| Ability to fit, select and size nodes in the node editor | feature | ListingShelf: zoom anchors at the corner; `CanvasArea` may take over |
| Ability to anchor a positioner to a point, not only an element | feature | TNIS: map-point anchors |
| Ability to render backend `AppError` codes and field errors | feature | backend SDK: parse `code` and `errors[]`, map per field, error boundary, label map |
| Ability to compose date and time inputs and constrained inputs | feature | ForeverPin: colour input over a pattern |
| Ability to display enum values with shared helpers | feature | ForeverPin |
| Ability to show a state with its action as one knob switch (`KnobButton`) | feature | SCFD 2026-11-26, developer: "really neat", extract it: a 42px pill track whose 34px round knob holds the action (✓ / ⏻, ▶, ■) and slides between start and end, the state's icon and words on the other side; track and knob tones, loading, readonly, 44px touch target. Built in `fe-harvest` `src/admin/harvestConsole/KnobButton.vue` for the source header's reading switch and run control; move it to `presentation/actions` with its spec and tests, add it to the component catalog, then re-point fe-harvest at it |
| Ability to group the app switcher's apps by category, with recents and icon-first tiles | feature | Ocharo 2026-11-03: `AppSwitcherMenu` draws one flat list of wide tiles with descriptions. Wanted, launcher-style: a recents block on top (the last ~3 apps opened, kept per browser), then the apps under category headings so later apps land in that structure; each tile an icon above its name, no description; public sites stay below. `AppSwitcherItem` gains a category, and Ocharo's `OcharoApps:*` config names each app's |
| Ability to split the emoji catalog and virtualize its grid | feature | ForeverPin |
| Ability to pin-enter digits quickly | feature | Haven |
| Ability to connect a realtime hub client | feature | Haven |
| Ability to show maps through a Leaflet wrapper | feature | Haven: the map vector |
| Ability to translate UI text with an i18n core | feature | Hijinx |
| Ability to render share cards | feature | Hijinx |
| Ability to run countdowns with a progress ring | feature | Hijinx |
| Ability to manage pass-the-phone turns | feature | Hijinx |
| Ability to draw from seeded random, no-repeat decks and weighted picks | feature | Hijinx, Arcade (daily keys) |
| Ability to spin a wheel and roll dice or coins | feature | Hijinx |
| Ability to persist a ref over a fault-tolerant storage port | feature | Hijinx |
| Ability to host a Telegram Mini App | feature | Arcade; extract after a second Mini App |
| Ability to reach the `RelativeTime` tooltip by keyboard | feature | Wheelhouse; the absolute time shows on hover only |
| Fix `PageHeaderActions` hydration under server rendering | fix | Renders in place on the server, teleports on the client |
| Deprecate `useAppQuery`'s `loading` beside `isFirstLoad` | engineering | Wheelhouse; decide across every query hook |
| Ability to size `SectionHeading` at `text-base` | feature | Wheelhouse panel titles override `[&_h2]` |
| Ability to size `DescriptionGroup` labels | feature | Wheelhouse overrides `[&_dt]:text-xs` |
| Ability to lazy-load and contain `Avatar` images | feature | Wheelhouse product icons all load at page open |
| Prove `useFormDialogSession` against a template parent | engineering | Its test parent is a render function that writes boolean props last, so the props-settle bug may pass unseen |
| Ability to set `retry` per `useAppQuery` | feature | Wheelhouse: a failing vitals snapshot makes 3 requests |
| Ability to show `MeterBar` as unavailable for a null value | feature | Wheelhouse resource meters |
| Fix `StatCard` optional props rejecting `undefined` | fix | Breaks under `exactOptionalPropertyTypes` |
| Ability to route `Breadcrumb` links and keep one line on phones | feature | Wheelhouse v0.5 `ScopeBar` routes clicks and truncates to the last two crumbs locally (`.wh-scope-trail`) |
| Ability to place `PageHeaderActions` in the app top bar | feature | Wheelhouse v0.5 mounts a hidden `PageHeader` in the top bar to host page actions (`.wh-page-actions`) |
| Ability to give `SidebarMenuSection` a header action | feature | Wheelhouse's Pinned "Edit" button is absolutely positioned |
| Fix `AppShellSidebar` nesting a `<nav>` around `SidebarMenu`'s own landmark | fix | Wheelhouse v0.5 sidebar has nested nav landmarks |
| Ability to use styled `SortableGroupMoveButton` and `SortableGroupHandle` | feature | Wheelhouse `PinEditor` and `WorkspacesPanel` style them locally |
| Ability to split `SidebarMenuGroup` into a link and a separate toggle | feature | Wheelhouse workspace rows open their page and fold with a chevron (`WorkspaceNavGroup.vue`) |
| Ability to draw `HeatmapCalendarGrid` over any range with per-cell tone, mark and live state | feature | Wheelhouse deployments grid: today ring, running pulse, sticky labels, sideways scroll, arrow keys, selected cell (local `ActivityGrid`) |
| Ability to multi-select branches and leaves in `TreeSelectPicker` with chips | feature | Wheelhouse deployments entity picker: workspace, product and service mixed, partial and implied states |
| Ability to pick a date-time range with presets | feature | Wheelhouse uses a native `datetime-local`; `DateRangePicker` is date-only and `DateTimeInput` needs Temporal |
| Ability to show one panel as a popover on desktop and a bottom sheet on phones | feature | Wheelhouse filter pickers |
| Ability to give infinite queries first-load and refreshing states for `DataRegion` | feature | Wheelhouse deployments list |
| Ability to render `TabsGroupTab` as a router link | feature | Wheelhouse product tabs are buttons, so they can't open in a new tab |
| Ability to give `NavItem` a chip variant | feature | Wheelhouse workspace chips use local classes |
| Fix `StatCard`'s trend row splitting its figure and caption into columns on narrow tiles | fix | Wheelhouse phone stat tiles wrap the caption under the figure with a local class |
| Ability to size `DeleteConfirm`'s trigger | feature | Wheelhouse added a local `size` prop: `md` in dialog footers, `sm` in rows |
| Fix `DialogFooter`'s `sm:justify-end` overriding a split footer | fix | Wheelhouse dialogs keep Delete on the left with a local override |
| Ability to show an info button with a stepped first-run intro | feature | Wheelhouse local `InfoPopover` + `createIntroMemory` (popover on desktop, sheet on phones, target ring); convention `domains/guidance/guidance.md` |
| Ability to put rich content in `TourPopover` steps | feature | Steps are plain text, so Wheelhouse's intro can't show swatches |
| Ability to turn off `PopoverContent`'s auto-focus on open | feature | Wheelhouse intros keep focus on the page |
| Ability to hide `DataTable`'s select-all and share column widths across grouped tables | feature | Wheelhouse catalog groups |
| Ability to draw several series in `Sparkline` | feature | Wheelhouse product cards stack dev and prod weekly bars locally (`WeeklyBars`) |
| Fix `RadioGroup`/`RadioInput` not showing the selected option inside a bottom sheet | fix | Wheelhouse phone sort sheet uses local `ChoiceChips` |
| Fix `PageHeader` actions not wrapping on narrow screens | fix | `shrink-0` and no `flex-wrap` |
| Ability to refresh a view's data when its tab returns after being hidden for a set time | feature | SCFD console, developer 2026-12-08: a flag per query turns it on and sets the hidden time; a polling interval while visible is part of the same design |

## Vectors

| Item | Type | Notes |
|---|---|---|
| Adopt the commands registry in both command palettes | engineering | each palette keeps its own item registry today |
| Complete the reporting vector | feature | session id, operation context, help links by error code, an add-details note after send, a flags snapshot, an offline outbox, client dedupe per fingerprint — wod-ws `ideas/feedbacks-spec.md` § Client increment 2 |
| Audit every module against swappable-modules, then retrofit | engineering | `conventions/development/swappable-modules.md`; per-module verdict first; covers the `QueryKey` alias, typed native escape hatch and router contract |
| Decide Temporal or `Date` before date components adopt `foundation/datetime` | engineering | date components and inbound HTTP data are Temporal-based |
| Agree exact decimal and int64 wire forms per endpoint with the backend SDK | engineering | no global SDK coercion policy |
| Ability to show per-leaf errors on union form fields | feature | when a second product wants inline union errors; a `forms.md` userland pattern first |
| Ability to validate a form field asynchronously with debounce | feature | when a second product needs a debounced uniqueness check |
| Ability to show advisory form warnings that never block submit | feature | when a product needs advisory validation |
| Ability to submit a form whose validation failed (`submitInvalid`) | feature | 2026-08 handoff: validate, show the errors and still send, the backend being the source of truth. The React forms engine has it (3 files in `src`); the Vue `AppFormOptions` has `submitOn` and `submitDebounceMs` but no `submitInvalid`. When a product wants the backend to judge |
| Ability to inspect form state in devtools | feature | on recurring form-debugging pain or a consumer request |
| Recognize duck-typed field errors by default | engineering | only when `foundation/http/FieldErrors.ts` opens for another reason |
| Ability to open one in-app devtools panel | feature | when a consumer wants one; query, router, flags, locale and theme in one shell |
| Ability to load a custom theme from a token CSS file | feature | hosted pages of a self-hosted service (Identity, File Storage) for an owner without an SDK theme — wod-ws `capability-forms.md` § Theming |
| Prove the app frame in a product | engineering | the Ocharo adoption, then each console's UI round — [migration](../architecture/app-frame-migration.md); verdicts for every row below in [app-frame-completeness.md](../architecture/analysis/app-frame-completeness.md) |
| Ability to show a page's empty, loading and error states in one frame look | feature | app frame vector; the Ocharo adoption, where five apps carry a local error fallback |
| Ability to pass navigation as data and get the sidebar and a phone bottom bar | feature | app frame vector; after three consumers adopt the `nav` slot unchanged |
| Ability to bind the frame to `vue-router` (`RouteAppFrame`) | feature | app frame vector; crumbs from route metadata and `router.push`, on the second consumer that repeats the wiring |
| Ability to read the frame's state below it (`useAppFrame`) | feature | app frame vector; a nav or page that needs `isRail` without the slot prop |
| Ability to place a page's actions in the bar, wrapping on a phone | feature | app frame vector; Wheelhouse's UI round |
| Ability to open the account menu as a sheet on a phone | feature | app frame vector; Wheelhouse's UI round (`ProfileSheet`) |
| Ability to emit `version.json` and the pre-paint script from one Vite plugin | feature | app frame vector; the first app with no status call to read its running version from |

## Docs

| Item | Type | Notes |
|---|---|---|
| Sync the root `THEMES.md` with the Vue `field` token | engineering | The Vue contract has 40 tokens; the React doc says 39. Its import lines and engine paths still read `@wod-beta/ui/...`; they should read `@wod-sdk-beta/fe/...` |
| Rewrite the engineering docs that still name `@wod-beta/ui` | engineering | `architecture/architecture.md` and `architecture/common-standards.md` name it in their headers, and `engineering/engineering.md` lists the 248-component React catalog as the SDK's. Point them at the Vue package, `eslint.config.js` and atlas; the F5 P1 pass fixed only `CLAUDE.md`, `README.md` and `codebase.md` |
| Make the catalog generator emit the legacy mark, or retire the catalog | engineering | The first line of `component-catalog.md` marks it the legacy React catalog (F5 D7), but `gen-catalog.mjs` writes the whole file, so the next regeneration drops it. Goes with the React package's removal |
| Delete the stale `enum-alignment` decision record | engineering | first confirm its 16-enum registry lives in the wod-ws `enums.md` convention |

## React package

React implementation and release are parked; pull from here only when React resumes. Four products still depend on the package (F5 D6), so it stays until the first row below is done.

| Item | Type | Notes |
|---|---|---|
| Remove the React package once its 4 consumers finish their Vue migrations | engineering | `tbs.frontend-services/apps/studio`, `museums-gallery.frontend-services/apps/web-react`, `transcript-forge.frontend-services/apps/web-react` and `prism.frontend-services/apps/legacy` still depend on `@wod-beta/ui` (F5 D6). Deletes `engineering/codebase/wod-front-beta-sdk/` (1776 tracked files), `.github/workflows/release.yml` and `test.yml`, the `.gitignore` showcase-coverage exception, `component-catalog.md`, `gen-catalog.mjs` and the `## Legacy React package` section of `CLAUDE.md` |
| Apply the frontend conventions sweep to the React package | engineering | `forwardRef` retirement, spec coverage, `Result` carrier and the Vue sweep's other rows |
| Extract hardcoded component strings onto the locale provider | feature | ~150–200 strings to `t(key, vars, fallback)` and per-component labels |
| Tune the soft-variant contrast tail, then fail stories on axe violations | engineering | ~60 combos wait on a design session; a dark-mode axe pass precedes the `'error'` flip |
| Ability to switch density modes | feature | Vue ships `data-density` |
| Ability to select rows, select all and virtualize the data table | feature | the table batch-6 set; sorting ships |
| Move the data table's sorting onto `foundation/selection` | engineering | nullish order, sort shape, accessor fallback and `Listbox` equality diverge today |
| Add the draft-autosave form recipe on storage v2 | feature | storage v2 shipped; the recipe story is still deferred |
| Fix `requireAuth` returnTo doubling the router basename | fix | basename apps only |
| Fix the command palette closing on its opening click | fix | MuseumsGallery guards it in the app |
| Fix the `element.ref` React 19 warning inside `Modal` | fix | MuseumsGallery |
| Ability to give `ToggleButtonGroup` items their own values | feature | MuseumsGallery |
| Finish the React doc-nit sweep | engineering | counts at 2026-07-07: ~185 component functions whose doc does not open `Renders`, ~340 interfaces and extension objects with a missing or `/* */` doc, 17 hooks whose doc does not open `Manages` / `Provides access to`, 5 `/* */` type-alias docs (`PaddingToken`, `ColorOverride`, `ColorProp`, `OverlayPosition`, `ButtonSize`), 96 `React.*` references to turn into named imports. Comments and imports only, so `tsc` and `eslint .` are the gate |
| Decide the React judgment-call nits | engineering | 37 `export default` (mostly compound-component roots and lazy pages; case by case), 17 `UPPER_SNAKE` constants (migrate gradually), 82 `T \| null` fields (per field), `twoColumn.asideSide` widened to the 4-member `Side` where a `HorizontalSide` would do |
| Settle `open` against `isOpen` on the React overlays | engineering | Dialog, Drawer, Popover, BottomSheet and CommandPalette keep `open` (a controlled triad); DisclosureButton, SpeedDial, Tour, UndoBar and LoadingOverlay took `isOpen`. Coherent by rule, mixed to read: unify one way |
| Bring React `MultiSelect` to Select's level | feature | the same ARIA pass, `isClearable` / `isSearchable` / `isLoading` and `useTypeahead` that Select and Listbox got; `useTypeahead` also into `nav/Menu` |
| Give the React dropdown family a data API, one value typing and one item registry | engineering | `options` / `renderItem` beside JSX children; `Select` is generic `<K, V>` while `Combobox` and `MultiSelect` are `string`-only; Select, Combobox, MultiSelect and Listbox hand-roll near-identical item registries |
| Write the tone-vocabulary decision record | engineering | `Button.danger` against `FAB.destructive` against `Spinner.brand` |
| Add a Storybook theme catalog story | feature | a swatch grid with a light/dark toggle over the 183 themes |
| Fix the showcase `RouteHeader` button inside a button | fix | `CollapsibleTrigger` wraps interactive content: console noise, the same class as the Theme Studio gallery bug fixed earlier |
| Ability to add a `react-hook-form` forms-engine adapter | feature | on preference only: engine adapters are the one forms item not built proactively. It would pass the same conformance suite as `house` and `tanstack`, but its uncontrolled model fights controlled inputs and v8 was mid-beta (2026-08 handoff) |

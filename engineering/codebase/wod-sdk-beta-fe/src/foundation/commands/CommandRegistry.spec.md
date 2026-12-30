# Command registration ownership

Each registration receives its own ownership token, including repeated registration of the same object.
A stale single or batch disposer cannot remove a newer registration.

CommandsProvider exposes a stable live facade over its current registry prop.
Scoped useRegisterCommands registrations move between provider registries when that prop changes.
Disposal unregisters from the current owner; live reads and subscriptions observe the replacement.
Command handlers, availability predicates, and icons resolve from the latest command source.

Registry handler exceptions still report through onError and reject the command promise.
A throwing subscriber never stops the others or loses a `register` disposer; it is reported as an uncaught error.

`useCommandRegistryVersion` (under `useCommandList`, `useAvailableCommands` and the shortcut hooks) subscribes through
`onClientReady`: on mount inside a component, at once inside an `effectScope`; disposing the scope unsubscribes.

## Notes on `Command.ts`

The command contract — the pure, framework-free vocabulary of the commands vector. A `Command` is one
invocable action (`file.save`, `nav.settings`) carrying everything a palette, menu, or keybinding layer needs
to present and run it: identity, label, extra search terms, an optional chord, and an availability predicate.

Two deliberate type choices keep the command payload independent of presentation:
- `icon` is `unknown`. Naming a Vue icon component type here would drag presentation into foundation; the
  render site knows its own icon library and casts (`command.icon as Component`).
- `context` is `unknown` rather than a generic parameter. Making `Command<TContext>` generic would force the
  registry, the search, and every composable generic too, for a payload that only the app's own `run` reads back.

Registry mechanics (register / run / subscribe) live in `CommandRegistry.ts`; this file stays a vocabulary.

## Notes on `CommandRegistry.ts`

The registry — the headless core of the commands vector: a mutable, insertion-ordered `id → Command` store that
a palette, menu, or keybinding layer reads from. Framework-free on purpose (no Vue import) so one can be
created at module scope, inside a provider, or in a plain node test.

Non-obvious decisions:
- Re-registering an existing `id` REPLACES the entry (last wins) and keeps its ORIGINAL position in `list()`.
  A `Map.set` on an existing key doesn't move it, which is what we want: a re-registration refreshing a command
  must not make the palette's rows jump around.
- A `register` disposer removes only the entry it registered. A stale disposer firing after a replace is a
  no-op — exactly what an effect cleanup racing a re-registration needs (cleanup runs after the next register).
- Expected missing/blocked/handler failures resolve to CommandRunResult. Programmer exceptions from
  predicates or handlers are reported to onError, then reject instead of masquerading as recoverable failures.
- Mutations bump a monotonic `version()` on top of notifying listeners. A subscribing composable needs a
  snapshot whose identity is stable between mutations; `list()` / `available()` build fresh arrays every call
  and would look changed on every read. The version number is the stable cursor those composables read instead.
- `registerAll` applies every entry then notifies ONCE, so registering a screen's ten commands wakes
  subscribers a single time.

## Notes on `CommandShortcut.ts`

The display half of a command's shortcut. A palette row shows `⌘K` / `Ctrl+K` next to the title; without this
helper every surface would re-derive that label from the raw `'mod+k'` string and eventually drift from what
`useCommandShortcuts` actually binds. Delegating to `foundation/shortcuts`' `formatChordString` keeps the label
and the binding on one parser, including the platform split (`mod` → ⌘ on Apple, Ctrl elsewhere).

An unparseable chord degrades to the raw string instead of throwing: a typo'd shortcut should render oddly, not
crash the palette rendering it. The error still surfaces loudly the moment the chord is bound.

## Notes on `SearchCommands.ts`

Search + ranking — the pure half of a palette's filter box. Kept out of the registry so any list can be ranked
(a static array, a scoped subset, an app set merged with the SDK's) without owning a registry, and so the
ranking is testable without mounting anything.

Non-obvious decisions:
- Matching covers `title`, `keywords`, and `group` only. `description` is deliberately excluded: a sentence-long
  description matches almost any short query, which floods the list and destroys the ranking.
- Ranking is tiered, not fuzzy. Fuzzy scoring reorders rows unpredictably as the user types; four ordered tiers
  (title prefix → title substring → keyword → group) stay legible and cheap.
- Ties keep the caller's original order — the sort is explicitly stabilized on the source index rather than
  relying on engine sort stability, so a palette's rows never reshuffle between keystrokes.
- An empty (or whitespace-only) query returns the SAME array reference it was given, so a `computed` caller
  doesn't churn on the common "nothing typed yet" path.

## Notes on `UseCommandRegistry.ts`

The Vue subscription seam over a registry — how a component updates when commands come and go.

The non-obvious part is why these track `registry.version()` instead of the command list directly: `list()` /
`available()` build a fresh array per call, so either as the tracked value would report a change on every
read. The monotonic version number is identity-stable between mutations, so it is what the subscription
mirrors into a `shallowRef`; the arrays are derived from it through a `computed` that touches the version.

The subscription is `foundation/state`'s `useStoreVersion`: attached once the client is ready and dropped with
the scope. A registry is plain in-memory state, so the SSR pass reads a correct version rather than a placeholder.

These composables take the registry explicitly (no injection), so a scoped palette can drive its own registry.
`CommandsContext.ts` provides the ambient-registry conveniences on top.

## Notes on `UseCommandShortcuts.ts`

Binds every available command that carries a `shortcut` to its chord, in one composable. This is the join
between the commands vector and `foundation/shortcuts`: the registry owns "what can run", `useHotkeyMap` owns
"what the keyboard did", and this composable keeps the two in sync as commands register and unregister.

Non-obvious decisions:
- The map is a GETTER over `registry.available()` that touches the version cursor, so it is rebuilt on every
  registry mutation and a command whose `when()` starts failing loses its binding instead of firing invisibly.
  `useHotkeyMap` accepts a `MaybeRefOrGetter` map for exactly this shape.
- Two commands claiming the same chord collapse to one entry — last registered wins, matching the registry's
  own last-wins rule for duplicate ids. Object keys can't hold both, and silently binding only one is better
  than throwing while building the map.
- `context` and `onRun` are read through `toValue` at trigger time, so changing either needs no re-binding.
- Chord parsing is NOT duplicated here — the raw `shortcut` string is handed to `useHotkeyMap`, which parses it
  with the same `isApplePlatform` option `commandShortcutLabel` uses for display.

## Notes on `index.ts`

commands — foundation seam. The "commands" half of a command-palette system, headless: a `Command` contract
(id · title · keywords · group · chord · `when` predicate · sync-or-async `run`), a framework-free
`createCommandRegistry()` store, pure ranked `searchCommands()`, and the Vue seam that binds them —
`CommandsProvider` / `useCommands` / `useRegisterCommands`, plus `useCommandShortcuts` wiring every command's
chord through `foundation/shortcuts`' `useHotkeyMap`.

The split matters: the registry answers "what can run", this slice never renders anything. A palette
(`presentation/nav/commandPalette`) is a CONSUMER — it reads `available()`, filters with `searchCommands`, and
labels rows with `commandShortcutLabel`, so the same command set can also feed a menu, a mobile action sheet,
or a keybinding-only surface with no palette mounted at all.

Chord parsing is never duplicated here — every chord string flows through `foundation/shortcuts`, so what a row
displays and what the keyboard triggers can't drift apart.

## Notes on `CommandsContext.ts`

The Vue seam — an ambient registry so a screen deep in the tree can contribute commands without threading a
registry through props, following the repo's `LocaleContext` / `DirectionContext` provide + inject shape.

Non-obvious decisions:
- `useCommands` THROWS without a provider, where `useLocale` falls back to a default. A locale has a sane
  default (`en-US`); a registry does not — a silent fallback would accept registrations into a throwaway store
  and the palette would just be empty, which is far harder to debug than a named error.
- `useRegisterCommands` keys its watcher on a CONTENT signature of the commands, never on array identity. The
  React original needed that to avoid an infinite register → notify → re-render → register loop; here it earns
  its place for a plainer reason: a `computed` array rebuilt on an unrelated dependency would otherwise churn
  the registry (and the palette's row order) for no change the user could see.
- Because the watcher skips identity changes, the entries it registers delegate `run` / `when` back through
  `toValue` to the LATEST value of the caller's source. Without that, a handler closing over reactive state
  would be frozen at the value that last changed the signature. Text metadata is part of the signature, so it
  re-registers when it changes; behaviour is always live. Net effect: the caller memoizes nothing.
- The signature is built with `JSON.stringify`, not a delimiter join: JSON quoting makes each field
  self-delimiting, so a title containing the delimiter can't forge a boundary and alias two different sets.
- Nothing here touches a platform global, so the registration watcher is `immediate` — a server-rendered
  palette lists the commands its subtree registered, exactly as the client does.

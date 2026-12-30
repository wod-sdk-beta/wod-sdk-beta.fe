# Flag evaluation boundaries

Scalar getValue, evaluate, and useFlag widen fallback literals to boolean, string, or number.
A provider may return another value of the same scalar kind.

Object getObject and evaluateObject require a Result decoder before the optional targeting context.
`useObjectFlag(key, fallback, decoder)` exposes the same boundary reactively.
Decoders accept unknown and return Result<T, unknown>; SDK validator results compose directly.
Missing and disabled flags return the already typed caller fallback without decoding it.
Malformed payloads, resolution metadata, throwing accessors, and decoder failures report faults and fall back.
Caller error-listener exceptions remain programmer exceptions; they are not silently swallowed.

Static maps and targeting dictionaries read only own keys.
Every initial and merged context is frozen; context arrays are copied and frozen.

Migration: replace object useFlag calls with useObjectFlag and a Result decoder.
Pass the decoder as the third getObject/evaluateObject argument; targeting context moves fourth.
Explicitly decode nested object fields; a generic type argument no longer asserts wire shape.

## Notes on `FlagClient.ts`

The evaluator. One rule governs the whole file: EVERY EVALUATION IS TOTAL — it returns a value of
the type asked for and never throws, whatever the provider does. A flag read sits inside render
paths and hot code; a throwing flag read would take a screen down over a config typo, which is the
opposite of what a kill-switch is for. So every failure mode lands on the caller's `defaultValue`:

```
  not configured        → reason 'default'   (no errorCode, NOT reported — normal during rollout)
  flag switched off     → reason 'disabled'  (no errorCode, not reported)
  wrong runtime type    → reason 'error'     errorCode 'typeMismatch'    → onError
  provider threw/failed → reason 'error'     errorCode 'providerError'   → onError
```

`onError` is therefore the ONLY channel that surfaces a fault — wire it to the feedback bus or a
logger. It is called outside a try/catch on purpose: a throwing app callback is an app bug and must
not be swallowed here. Context subscribers are isolated: a throwing one is reported, never rethrown.

The runtime type check is not belt-and-braces over TypeScript — the provider's typed `resolve*`
signatures describe an untyped wire payload, so the check is the only thing that actually holds.
`number` additionally rejects `NaN` / `Infinity`: neither survives a JSON round-trip intact, so
either one means the payload is broken, not that the flag is set to a strange number.

## Notes on `FlagProvider.ts`

The backend seam: one interface a flag source implements (LaunchDarkly, Unleash, GrowthBook, a
`/api/flags` fetch, or the built-in `staticFlagProvider`). Everything above it — typing, defaulting,
targeting-context merge, Vue wiring — is source-agnostic.

NOTE ON NAMING: `FlagProvider` (here) is the OpenFeature-shaped BACKEND ADAPTER. `FlagsProvider`
(plural, `FlagsProvider.vue`) is the Vue provider component. Same split as the spec, which pairs a
provider with `<OpenFeatureProvider/>`; the plural is always the component one.

Resolution is SYNCHRONOUS by design, unlike the spec's async provider API. A flag read happens
inside a `computed` (`useFlag`), where an async read would force a suspense boundary or a loading
flicker on every gated element. So a provider holds an in-memory snapshot and resolves out of it;
fetching that snapshot is the adapter's own business, and `onContextChange` is the seam where a
remote adapter refetches after the targeting context moves.

The four typed `resolve*` methods are typed for the CALLER's convenience only — the client
re-checks every resolved value at runtime, because a remote adapter's payload is untyped wire
data and a stale flag definition really does hand back a string for a boolean flag.

## Notes on `FlagTypes.ts`

OpenFeature-SHAPED vocabulary, mirrored structurally — NO `@openfeature/*` dependency, exactly
like `foundation/validators` vendors the Standard Schema spec types. An app that later
adopts the real OpenFeature JS SDK re-points its adapter and keeps every call site: evaluation
context, resolution details, reason, error code and variant all carry the spec's meaning.

Three deliberate divergences, each in service of "every evaluation is total" (see FlagClient.ts):

- reasons are lowercase house strings (`'targeting'`, not the spec's `TARGETING_MATCH`), matching
  the `AuthStatus` / `NoticeTone` const-object shape used everywhere else in this SDK;
- a MISSING flag is `reason: 'default'`, NOT an error — an unconfigured flag is the normal state
  during a rollout, so it carries no `errorCode` and never reaches `onError`. Only a genuine
  fault (wrong wire type, throwing provider) is an error;
- object flags are constrained to a JSON _object_ (`JsonObject`), not the spec's whole
  `JsonValue` — a top-level array or scalar flag is expressed as its own typed flag instead.

## Notes on `StaticFlagProvider.ts`

The in-memory provider: the test double AND the local-dev default (`createFlagClient()` with no
provider runs an empty one, so every flag cleanly returns the caller's default).

A flag is either a bare value (`{ newNav: true }`) or a definition carrying variants, targeting
rules and an off switch. Rules are evaluated top-down, first match wins — deliberately no
rule algebra: this is a local stand-in for a real flag service's targeting, not a rules engine.

A definition with a key other than `value`, `variant`, `isEnabled` or `rules` is refused: every evaluation serves the
caller's default with `reason: 'error'` and reports the key through `onError`. A map written for another release (an
off switch spelt `disabled`) or a misspelt key would otherwise serve a value its author had switched off. An object
flag whose payload has a `value` member of its own needs the long form: `{ value: { value: 5, unit: 'px' } }`.

VALUES ARE NOT VALIDATED ON PURPOSE: the typed `resolve*` methods cast their entry rather than checking it,
so a map declaring `{ newNav: 'yes' }` really does hand a string to `getBoolean` — which is what
makes this provider a faithful double for the `typeMismatch` path the client guards.

## Notes on `index.ts`

@wod-sdk-beta/fe/flags — headless feature-flag evaluation, OpenFeature-SHAPED but dependency-free
(the vocabulary is mirrored structurally, exactly as `foundation/validators` vendors the
Standard Schema spec — see FlagTypes.ts for the three deliberate divergences).

`createFlagClient({ provider })` evaluates boolean / string / number / JSON-object flags against a
`FlagProvider` — the one seam a backend adapter implements. Every evaluation is TOTAL: it returns
the type asked for and never throws, falling back to the caller's `defaultValue` on a miss
('default'), an off switch ('disabled'), a wrong wire type ('error' + 'typeMismatch') or a
provider that throws or reports a failure ('error' + 'providerError'); `onError` is the only channel that surfaces a
fault. `staticFlagProvider(flags)` ships in the box as the test double and local-dev default, with
rule-based variants so targeting is exercised without a flag service. `FlagsProvider` + `useFlag`
mirror the provide/inject seam of `foundation/primitives`' `DirectionProvider`, standalone
fallback included — a flag read works with no provider mounted. This subpath carries NO peer
dependency (plain Vue) and NO UI: gates, banners, and admin panels stay app-side.

Naming, once: `FlagProvider` (singular) = the backend adapter · `FlagsProvider` (plural) = the
Vue component. Same split as the spec.

PORT NOTE: `useFlag` returns a `ComputedRef<TValue>` where React returned a bare `TValue`, and
accepts its `key` / `defaultValue` as `MaybeRefOrGetter` — a bare value could never re-evaluate,
and the reactive params are what let a flag read follow a changing key. `useFlags()` still returns
the plain `FlagClient`. Everything below the seam is framework-free and byte-identical to React.

## Notes on `FlagsContext.ts`

The Vue seam over `FlagClient` — the provide/inject + composable pattern used by
`foundation/primitives`' `DirectionProvider`, including its standalone fallback: `useFlag` works
with no provider mounted (every flag returns the caller's default), so an SDK component may read
a flag without forcing every consuming app to wire one.

NOTE ON NAMING: `FlagsProvider` (plural) is the Vue component in `FlagsProvider.vue`;
`FlagProvider` (singular, `FlagProvider.ts`) is the backend adapter it evaluates against. Same
split as OpenFeature.

RE-EVALUATION ON CONTEXT CHANGE. The client is created once and never re-created — swapping it
mid-life would drop its subscribers — so a context change cannot propagate by client identity.
Instead the provider subscribes to the client and bumps a `revision` ref; every `useFlag` computed
reads that ref, so a context change invalidates all of them at once. Evaluation is a synchronous
map lookup, so the computed re-evaluates on read with no extra bookkeeping, and never goes stale.

NARROWING. The revision is a ref read inside each `useFlag` computed rather than a value carried
by the context, so only the flags actually read are re-evaluated, and only the components that
depend on a CHANGED flag re-render — Vue's dependency graph does the narrowing.

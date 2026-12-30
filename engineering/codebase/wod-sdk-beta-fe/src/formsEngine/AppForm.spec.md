# AppForm contract

`AppFormOptions<TInput, TOutput = TInput>` separates editable values from successful schema output. `values`, fields, defaults and reset use `TInput`; `onSubmit` receives `TOutput` and returns the shared `Result`. A schema-free form uses the editing shape as its output. A transforming form supplies its schema; invalid input never bypasses that transform.

`handleSubmit` resolves a boolean UI verdict. Expected request failures remain typed `AppError` values in `state.submitError` when field messages do not represent them fully. The field mapper accepts HTTP failures through the default `fieldIssues` adapter. Unexpected delegate exceptions use a safe fallback instead of rendering exception text.

Both house and TanStack adapters validate one input snapshot and submit its corresponding parsed output. Newer editing values remain intact. Repeated submits for the active snapshot coalesce. A newer trigger queues one trailing latest snapshot; intermediate edits coalesce. A failed latest save remains dirty and does not automatically retry.

Successful saves advance the dirty baseline to the submitted input snapshot. `reset()` restores that current baseline; `reset(next)` establishes a new baseline. Reset invalidates pending completion display updates and clears queued autosave. Reset and scope disposal abort the owned submit signal, clear timers and suppress later submission callbacks. Abort is a client lifecycle signal, not a server rollback: a request already sent may still finish remotely.

The facade owns submission sequencing. TanStack owns values, field metadata and change/blur validation; the facade shares its snapshot parse with TanStack's schema validator. Native `form.engine` methods are vendor escape hatches and do not promise facade lifecycle semantics.

`validate()` validates the configured whole schema without submitting. `validate({ fields, schema })` gates a step without replacing that configured final schema: an optional step schema receives the full input snapshot, and selected paths include descendants. Root/cross-field issues always block the gate. A subset updates only selected client errors (plus root errors), retains other errors and touches only selected paths. Its boolean describes that gate, while `state.isValid` describes all currently known client/server errors; neither a passing subset nor unvalidated fields prove final validity. Final `handleSubmit` always runs the whole configured schema and submits its parsed output. Async gates return false after edits, reset, cancellation, session invalidation or a submit or whole-form validation that overtakes them (`isValidating` then follows the newer run); obsolete issues never land. Standard Schema has no cancellation protocol, so schema execution itself may finish later.

`onSubmit(values, { signal })` receives an owned AbortSignal; pass it to the request transport. `cancelSubmit()` aborts that work, clears pending autosave, resolves the active verdict false, releases pending flags and records `AppErrorType.Cancelled` while retaining edits and the saved baseline. It suppresses late completion even when the delegate ignores abort. `invalidateSession(next?)` aborts and resets old-session work without a cancellation banner: supply the new identity's initial values (including an empty editing model on logout). Without `next`, it restores the current saved baseline; the form cannot invent a domain-specific empty model. Compose this explicit hook with the app's auth-session subscription. Await the active handleSubmit promise before an immediate replacement attempt; intervening edits/triggers coalesce through the same queue.

A form inside a dialog starts each session with `useFormDialogSession(form, { open, initialValues, onOpen })`. It calls `invalidateSession(initialValues())` whenever `open` turns true (and on setup when already open), in Vue's pre-flush, after every prop of the opening update has landed: values derived from the record prop are current even when the parent switches the record and opens the dialog in one update. A `flush: 'sync'` watcher on `open` resets from the previous record instead. Edits survive while the dialog stays open; `onOpen` clears view-local state.

`handleSubmit(event)` captures the form event's current target before awaiting. A current failed manual attempt waits for Vue's DOM update, focuses the first enabled invalid control and otherwise focuses `[data-form-error-summary]` within that form. Give the summary `tabindex="-1"` and render the actual errors there. Imperative calls supply `focusRoot: () => formElement`; no document-wide lookup occurs. Disabled/hidden/inert controls are skipped. Reset, cancellation, invalidation and disposal suppress obsolete focus. Autosave and `validate` never move focus. The view owns one coordinated announcement surface (field descriptions plus a single summary live region); the engine does not create a competing announcer.

Verification: `tests/unit/formsEngine/Submission.dom.test.ts` and `ErrorDisplay.dom.test.ts` run the same cases under both mounted Vue adapters; `FormsEngine.test.ts` covers path/mapping and basic state behavior.

`form.field(path)` returns the field's `FieldBinding` (the `AppFieldApi` alias): one object per path across commits, every member a live getter, `isDisabled` the form's `isDisabled` option. Bind it to the presentation `Field` (`:field="form.field('slug')"`); its default slot hands the same object back as `field`. `onBlur` is never auto-wired: bind `@blur="field.onBlur"` yourself.

Supported writes are `field.value`/`field.setValue`, `form.setValue`, array operations and `reset`. The `values` objects are read views; direct nested mutation is unsupported and does not notify the form. Plain objects, arrays and Date values detach at ingress and at each validation/submission boundary, so caller-held defaults or accidental direct writes cannot change a pending supported-value snapshot. Validation receives a separate copy from the saved-baseline snapshot. Editing trees must be acyclic.

File/Blob, Temporal and custom class instances are opaque immutable leaves retained by identity. Replace them through a setter; mutable class internals require a plain editing model instead. The form neither JSON-serializes these leaves nor strips their prototypes. Dirty comparison is `foundation/collections` `deepEqual`: identity for opaque leaves, contents for `Map`, `Set`, `RegExp` and binary buffers, string keys only.

Synchronous and asynchronous schema exceptions settle the form's boolean verdict as false with a safe validation fallback. Both validating/submitting state and the in-flight latch release, so retry can run: the next validation asks a schema that threw again, even for the same values. Expected schema issues and Standard Schema output retain their existing protocol.

## Error display

Validation is form-wide (cross-field rules keep working), but a field shows its client error only after it is touched, after a submit attempt, or — under `validateOn: 'change'` — after it changed. `field.errors` and the `Field` slot's `isInvalid` follow that per-field state, so blurring one field under `validateOn: 'blur'` never surfaces another field's pending error.

- Touched: the field blurred (`field.onBlur`) or a scoped `validate({ fields })` selected it; a touched path covers its descendants. `isTouched` reports exactly this plus any submit attempt.
- Changed: a write reached the path (`field.value`, `setValue`, array operations on its array). It displays only under `validateOn: 'change'`; `'blur'` and `'submit'` wait for blur or submit, so typing never shows an error mid-edit.
- Submit attempts (`handleSubmit`, auto-submit, `validate()` without scope) show every error. `reset()` clears all marks.
- Server errors (`setFieldErrors`, mapped submit failures) always display, whatever the marks, until the field changes.
- `state.isValid` stays form-wide: hidden client errors still make it false. `validateOnMount` seeds `isValid` and surfaces no field error until interaction. Both engines seed it in the turn of the mount: the tanstack adapter runs the facade's whole-form pass (touching no field) ahead of TanStack's own timer-scheduled pass, which then takes over (`tests/unit/formsEngine/ErrorDisplay.dom.test.ts`, run under both engines).

## Unreadable text

A control may show text that is no value, such as the 31st of February, over the value its field still holds. Inside a bound `Field` it reports that through `FieldBinding.reportUnreadable({ message, restore })` and calls the returned release once the text is gone; the release says whether an array operation has moved the field's row since.

- While it stands, `field.errors` is the message alone, whatever `validateOn` says: the schema's messages are about the held value, so none says "Required" over a filled field. `state.isValid` is false.
- `handleSubmit`, an autosave and `validate()` answer false, a scoped `validate({ fields })` when it selects the field. A refused submit focuses the field as for any other error.
- `reset`, `invalidateSession`, a write to an object or array that holds the field, and a write to the field that changes nothing call `restore`, which shows the held value again. A write that changes the field reaches its control as a new value; of several controls in one `Field`, the one whose part stays the same keeps its text.
- `submitOn: 'change'` saves each readable value on the way, such as 5 on the way to `5e`.
- An error follows its row through array operations and goes with an unmounted control. An autosave held back beside it runs once it is gone.

Both adapters keep the reports in one record, `UnreadableTexts.ts`. Verification: `tests/unit/formsEngine/UnreadableTexts.dom.test.ts` and `UnreadableField.browser.test.ts`.

## Discriminated array rows

Call `useFieldArray` with the array's complete element union. Do not claim a narrower branch through its generic.
Create a runtime-checked branch with `variant`; render its typed `field` accessor only while `matches` is true.

```ts
type Rule = { kind: 'fallback'; destination: string } | { kind: 'country'; country: string; destination: string };

const rules = useFieldArray<Rule>(form, 'rules');
const countryRules = rules.variant((rule): rule is Extract<Rule, { kind: 'country' }> => rule.kind === 'country');
```

```vue
<Field v-if="countryRules.matches(row.index)" :field="countryRules.field(row.index, 'country')" v-slot="{ field }">
  <TextInput v-model="field.value" />
</Field>
```

## Array identity and stale validation

`form.array(path).keys` owns row identity across all bindings and direct facade operations. Reorder remaps nested-array keys; scalar field edits preserve identity. Whole-row/array replacement and reset create fresh keys. `useFieldArray` renders that same canonical identity rather than a separate local registry. Invalid indices are ignored. Direct native `engine` mutations bypass this facade identity contract; use the shared array/setValue/reset APIs for rendered rows.

Async validation resolves false and cannot publish old errors when the validated values changed while awaiting the schema. Both house and TanStack adapters share this behavior.

## Notes on `AppForm.ts`

The facade contract every engine adapter satisfies (engineering/architecture/analysis/forms-engine.md §4).
Contract types are engine-free; each adapter subpath (`/forms-engine/house`,
`/forms-engine/tanstack`) exports the same `useAppForm` over its engine.
Semantics are pinned by `tests/unit/formsEngine/Submission.dom.test.ts` under both Vue adapters,
not just by these signatures.

THE ONE SHAPE THAT IS NOT A 1:1 PORT — THE READ PATH. React subscribed through a render prop
(`<form.Subscribe selector={s => s.values.style}>{style => …}</form.Subscribe>`), and reading
four fields meant four nested render props. In Vue, reading a reactive value inside a template
IS the subscription, so the facade exposes the state DIRECTLY — `form.values.style`,
`form.state.isSubmitting`, `form.state.submitError` — and the `Subscribe` component is gone
along with `AppSubscribeProps` / `AppSubscribeComponent`. Its one irreplaceable job survives as
{@link AppForm.useFormState}: a slice with a CUSTOM equality, which `computed` (always
`Object.is`) cannot express. Bind a field with `form.field(path)` into the presentation `Field`,
which owns the chrome and the one `FormControlProvider` per field.

## Notes on `FocusFirstInvalid.ts`

Focus-first-invalid — the submit-rejection a11y hop (engineering/architecture/analysis/forms-vector-next.md F-2e).
Contract-neutral by construction: it reads the `aria-invalid="true"` the FormControlContext
glue stamps on every wired control, so it behaves identically on every engine adapter
(house, tanstack) and for client AND server errors — anything that flips a field invalid.
DOM order = visual order, so "first" matches what the user sees.

## Notes on `FormGlue.ts`

Engine-free field glue — the live-getter factories BOTH adapters build their reactive surface from: a getter reads
the engine's `shallowRef` and whoever reads the getter is subscribed. The chrome and the one `FormControlProvider`
per field belong to the presentation `Field`, which binds a field from `form.field(path)`; this module renders
nothing and never imports presentation.

## Notes on `SchemaValidation.ts`

Whole-schema Standard Schema plumbing: run `schema['~standard'].validate` over the
form values and normalize failure issues to a `path → messages` map keyed by the
same loose string paths fields use. Root-level issues (no path) key under `''` —
they hold `isValid` false even though no field renders them.

THE SPEC HAS NO SLOT FOR A RULE CODE. `StandardSchemaV1.Issue` is `{ message, path }`, so a schema's
machine tags are erased the moment it is read through the spec — including our own validators', which
carry one on every issue. That erasure is why the client could not render from a message catalogue
(`foundation/validators/Messages.ts`) even though the codes existed all along.

SO A HOUSE VALIDATOR IS READ NATIVELY. When the schema reports our vendor, `validate()` is called
directly for the un-erased result, and its codes reach the catalogue. Detection is a string compare on
`['~standard'].vendor` plus a shape probe — deliberately NOT an `instanceof Validator`, which would
pull the validator slice's runtime into this bundle for every consumer, including the ones on zod.
A third-party spec schema takes the plain path and renders its own messages, exactly as before.

## Notes on `SubmitErrors.ts`

Server-error → form wiring shared by every adapter (R5): map a thrown submit error
to `path → issues` (default: `foundation/http` `fieldIssues`, both .NET shapes),
rewrite each server path onto a form path, land matches on fields, and coerce the
remainder into the form-level `submitError`.

WHY ENTRIES ARE `string | FieldIssue`: the default mapper now keeps each failure's rule code, so a
message catalogue can re-render it in the client's voice (`foundation/validators/Messages.ts`). A
custom `mapSubmitError` that still returns plain strings stays valid — a string is read as a
code-less issue, which resolves to itself. Adopting the catalogue is therefore additive at every
call site, and a form that ignores it behaves exactly as it did before.

## Notes on `UseFieldArray.ts`

Row-render helper for the array at `path`. `TItem` is the row element type; row fields bind
one level deep (`keyof TItem`), typed, cast-free. Reuses `form.array(path)` for the ops
(row + error/touched reindexing stays in the adapter) and subscribes to its canonical row keys,
so containers re-render on structural changes but not on per-row field edits —
each `array.field(index, name)` is its own value subscription. Works identically on `house` + `tanstack`.

`rows` / `length` are live getters, so `v-for="row in array.rows"` reads the current rows on
every render; destructuring the returned object takes a snapshot of both.

## Notes on `HouseFormCore.ts`

The house micro-store — one immutable state object in a `shallowRef`.
SCOPE CEILING (engineering/architecture/analysis/forms-engine.md §7): flat + dot-path store, whole-schema
Standard Schema validation, arrays, dirty/touched, submit pipeline. NO typed deep
paths, NO per-field async/debounce validators, NO linked-field graphs — a form that
needs those uses the tanstack adapter. Complete shared facade capabilities here;
vendor-specific graphs remain the `form.engine` escape hatch.

NOTIFICATION IS THE `shallowRef` ITSELF — no listener list, no subscribe call. `commit` assigns
the ref and any getter that reads it is tracked wherever it is read. State stays ONE
frozen-by-convention object replaced whole, and the generation caching below hands out
identity-stable per-path slices so a field re-renders only when its own slice changed.

## Notes on `UseAppForm.ts`

The house adapter's `useAppForm` — the facade contract over the zero-dependency
micro-store. The returned form object is stable for the owning scope's lifetime and every
state member on it is a live getter, so `form.values.title` / `form.state.isSubmitting` read
in a template ARE the subscription; `form.engine` exposes the native {@link HouseFormEngine}
(the 90/10 escape hatch — typed here, `unknown` on the shared contract).

Pass a getter / ref when an option must stay live (see `AppFormOptionsSource`); a plain object
is read once, which is what `defaultValues` + a closure `onSubmit` want.

Call it in `setup()`: the pending `submitOn: 'change'` timer is released on scope teardown,
which is the whole of React's unmount effect here.

## Notes on `index.ts`

@wod-sdk-beta/fe/forms-engine/house — the zero-dependency house micro-engine.
The true vendor hedge behind the `/forms-engine` facade: a flat + dot-path store in a
`shallowRef`, whole-schema Standard Schema validation (sync or async, with `validateOn`
timing), push/insert/remove/swap/move array ops with row-scoped error and touched reindexing,
dirty/touched tracking against a resettable baseline, and the full submit pipeline
(`mapSubmitError` → `mapFieldPath` → field errors, remainder → `submitError`).

SCOPE CEILING (engineering/architecture/analysis/forms-engine.md §7 — enforced, not aspirational):

- NO typed deep paths (loose string paths; top-level keys infer their value type)
- NO per-field async / debounced validators (whole-schema only; async schemas ride `isValidating`)
- NO linked-field graphs / listeners
  A form that outgrows this ceiling switches its app's `src/form.ts` pin to the tanstack
  adapter — the house engine must stay a micro-engine, never a third form library.

## Notes on `TanstackFormOverlay.ts`

The adapter-owned overlay store — the contract state TanStack Form does not model
(engineering/architecture/analysis/forms-engine.md §4/§5). TanStack has no client/server error merge, its
touched marks on change (contract: blur OR submit attempt), its dirty is sticky
per-field (contract: deep-compared against a resettable baseline), and its array
reindexing of field meta differs from the contract's remap rules. All four live here,
outside TanStack state, exactly like the house engine keeps them:

- `serverErrors` — the server-error overlay, cleared per-path on the next change,
  replaced wholesale by `setFieldErrors`, remapped through array ops.
- `baseline` — the dirty baseline `reset(next)` re-seeds.
- `touched` — blur marks; `submitCount > 0` touches everything.
- `changed` — paths a write reached; with `validateOn: 'change'` a changed field shows its
  client error (see `AppForm.spec.md` § Error display).
- `isSubmitting` / `submitError` — the contract submit pipeline flags: `isSubmitting`
  wraps only the app's `onSubmit` call (not TanStack's validation window), and
  `submitError` holds the failure remainder no field could represent.

The overlay is one immutable object in a `shallowRef`, so a read of `state.value` is the
subscription. TanStack's own store stays a `@tanstack/store` `Store` — the adapter bridges it
separately.

The tanstack adapter — the facade contract over `@tanstack/vue-form` (optional peer).
TanStack owns values, validation scheduling, and the submit lifecycle; the overlay
(`TanstackFormOverlay`) owns everything the contract pins that TanStack models
differently — server-error merge/clearing, baseline-compared dirty, blur-or-submit
touched, contract array reindexing, `submitError` (see the overlay's module doc).

Validation wiring: the whole-form Standard Schema runs as a TanStack form-level
`onDynamicAsync` validator under `revalidateLogic` — `validateOn` maps 1:1 onto its
pre-submission `mode` ('submit' default / 'blur' / 'change'), and `modeAfterSubmission:
'change'` gives the pinned post-attempt change-revalidation. The validator returns
TanStack's global `{ form?, fields }` error shape, so client errors land in TanStack
field meta (created on demand — no TanStack `Field` mounts needed) and `state.isValid`
stays engine-native. Adapter notes (both mirror the contract's static options intent):

- `validateOn` is creation-pinned; schema and message values are read per run.
  Schema presence may change through the options getter.
- Escape-hatch writes (`engine.setFieldValue`) bypass the overlay — server-error
  clearing and touched semantics then follow TanStack, not the contract.

HOW STATE IS READ. `@tanstack/vue-form` is `form-core` under a Vue host binding.

- The returned instance is `FormApi & VueFormApi`.
- TanStack's store is a `@tanstack/store` `Store`, invisible to Vue's tracker. It is bridged
  ONCE, here, into a `shallowRef` (`bridgeStore`); every contract read then flows through
  Vue reactivity. `form.useSelector` would do the same per slice, but it wraps its ref in
  `readonly()`, which would hand values back through a proxy and break the identity compares
  the reader and `deepEqual` rely on.
- `useForm` applies its options ONCE (Vue's `setup` runs once), so the options object must
  stay stable: `reset()` keeps `tanstackOptions.defaultValues` in step with TanStack's own
  copy.

@wod-sdk-beta/fe/forms-engine/tanstack — the DEFAULT engine adapter over
`@tanstack/vue-form` (optional peer; installed only by apps that pin this adapter).
Implements the full facade contract with TanStack owning values, validation scheduling
(`revalidateLogic` + a form-level Standard Schema bridge), and the submit lifecycle,
while the adapter-owned overlay keeps the contract semantics TanStack models
differently: client/server error merge with per-field clear-on-change, baseline-
compared dirty (`reset(next)` re-seeds), blur-or-submit touched, contract array
reindexing of row-scoped errors, and the `submitError` remainder.

Past the contract, `form.engine` exposes the native TanStack instance — typed deep-path
`engine.Field`/`engine.Subscribe`, per-field validators, listeners — per the 90/10
escape-hatch rule (engineering/architecture/analysis/forms-engine.md §4). Overlay-backed semantics apply
only through the contract surface; native writes follow TanStack's own rules.

`@tanstack/vue-form` shares `form-core` with the React package, so every engine call the
React adapter made survives verbatim; what changed is the READ side — TanStack's store is
bridged once into a `shallowRef` so the contract's reactive surface is plain Vue.

@wod-sdk-beta/fe/forms-engine — the engine-free forms facade contract.
One house surface (`useAppForm` options/result) implemented by swappable engine adapters;
the seam is the import path: apps pin an engine once in `src/form.ts`
(`export { useAppForm } from '@wod-sdk-beta/fe/forms-engine/house'`) and screens import
from `@/form` — changing engines is editing that one line. This entry carries the contract
types, the Standard Schema v1 spec types (zero runtime dep — any zod/valibot/arktype
schema plugs in), the engine-free field glue + the reactive-surface factories, and the
server-error pipeline defaults (`fieldErrors` ProblemDetails mapping + camelCase path rewrite).
Behavior across engines is pinned by the conformance suite.

ONE FIELD, ONE ROUTE: `form.field(path)` hands a field over as data (`FieldBinding`), and the presentation `Field`
binds it (`<Field :field="form.field('slug')" v-slot="{ field }">`) — it owns the chrome and the one
`FormControlProvider` per field; this entry renders nothing.

Adapters: `/forms-engine/house` (zero deps) · `/forms-engine/tanstack` (default, optional
`@tanstack/vue-form` peer). Neither peer is reachable from this entry.

PORT NOTE — `Subscribe` IS NOT HERE. React's read path was a render prop
(`<form.Subscribe selector={s => s.values.style}>`); in Vue, reading `form.values.style` IS the
subscription, so the component and its `AppSubscribeProps` / `AppSubscribeComponent` types are
gone, as is `createSubscribeComponent`. `form.useFormState(selector, isEqual)` keeps the one
capability plain reactivity lacks — a slice with a custom equality — and returns a `Ref`.

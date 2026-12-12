# ListboxPicker

Renders a keyboard-navigable option list with type-to-select, single or multi selection, and per-item indicators.

Source: [ListboxPicker.vue](ListboxPicker.vue).

Public import: `import { ListboxPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The payload is a `ChoiceValue<T, TMultiple>` (`src/presentation/forms/ChoiceValue.ts`): `T | null` while `isMultiple` is off, `ReadonlyArray<T>` while it is on. `null` means nothing chosen, so no option reads selected; an uncontrolled single list starts at `null`, a multiple one at `[]`. A bare `is-multiple` attribute turns the multiple mode on.
- `isMultiple` is fixed for the component's lifetime; its behaviour on a runtime switch is unspecified. To switch, change the component's `key` so it remounts.
- A non-literal `:is-multiple="flag"` (type `boolean`) types the payload as the union `T | null | ReadonlyArray<T>`, so the handler narrows it.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element     | Touch change                                                                                                  | Kind           |
| ----------- | ------------------------------------------------------------------------------------------------------------- | -------------- |
| option rows | at least 44px tall (`pointer-coarse:min-h-11`), content centred: a dense list's 44px row is the platform norm | visible height |

## Props

| Prop           | Type                        | Required | Default        | Meaning                                                                             |
| -------------- | --------------------------- | -------- | -------------- | ----------------------------------------------------------------------------------- |
| `variant`      | `SurfaceVariant`            | no       | —              | The surface style.                                                                  |
| `tone`         | `SurfaceTone`               | no       | —              | The surface tone.                                                                   |
| `radius`       | `SurfaceRadius`             | no       | —              | The corner radius.                                                                  |
| `padding`      | `SurfacePadding`            | no       | —              | The inner padding. Default `xs` (p-1), for items breathing room.                    |
| `elevation`    | `SurfaceElevation`          | no       | —              | The elevation / shadow step.                                                        |
| `isMultiple`   | `boolean & TMultiple`       | no       | `false`        | The multi-select state — the value becomes an array and items toggle.               |
| `modelValue`   | `ChoiceValue<T, TMultiple>` | no       | —              | The selection, controlled. The `v-model` binding target.                            |
| `defaultValue` | `ChoiceValue<T, TMultiple>` | no       | `null` or `[]` | The initial selection when uncontrolled. `null` (single) or `[]` (multiple).        |
| `isDisabled`   | `boolean`                   | no       | `undefined`    | Disables all items when true.                                                       |
| `isEqual`      | `EqualityFn<T>`             | no       | —              | Compares item values for equality; defaults to `Object.is`.                         |
| `indicator`    | `ListboxPickerIndicator`    | no       | —              | Sets the selection-indicator style; default `check` (single) or `checkbox` (multi). |
| `tabindex`     | `number`                    | no       | —              | The tab index of the list container. Defaults to `0`, or `-1` while disabled.       |

## Emits

| Event               | Signature                                                  | Meaning                                                                                      |
| ------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: ChoiceValue<T, TMultiple>];` | Fires when the reader picks an option, or toggles one in multiple mode — the `v-model` half. |
| `active-change`     | `'active-change': [id: string \| null];`                   | Fires when the highlighted option changes by key, pointer or the auto-highlight on mount.    |

## Slots

| Slot      | Signature             | Meaning                                                              |
| --------- | --------------------- | -------------------------------------------------------------------- |
| `default` | `default(): unknown;` | The options, as `ListboxPickerItem` / `ListboxPickerGroup` children. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Active row while a search hides rows: [ListboxActiveReconcile.dom.test.ts](../../../../tests/unit/presentation/forms/ListboxActiveReconcile.dom.test.ts) — 240 leading rows hidden, the active one included, with no recursive-update error.
- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

The active option reconciles once per update flush, after its jobs, when items register, unregister or become disabled, however many do, so a search that hides hundreds of rows moves the active option once. The selected enabled option wins; otherwise the first enabled option becomes active. Empty registries expose no stale active id. Disabled and read-only state inherit Field context and guard keyboard, pointer and selection callbacks.

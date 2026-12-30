# Field

Renders label, control, helper and error as one block, wiring the control through form-control context.

Source: [Field.vue](Field.vue).

Public import: `import { Field } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- A label, helper or error slot may come and go with a `v-if`: the control's name, description and invalid state follow.
- A `Field` inside a composite that keeps an outer field to itself (a part of `AddressEditor`) wires its own control.
- A control that shows text it cannot read tells the bound `field` through the context (`reportUnreadable`, which returns the release): the field's error is then the control's message alone, and its form does not submit ([AppForm](../../../formsEngine/AppForm.spec.md#unreadable-text)). Unbound, the control shows its mark and the `Field` no words.
- Skeleton mode keeps the label line, the control's height and radius and the helper lines; one flag here switches
  every part inside.
- The label, error and helper carry their own 6px margins; the block has no flex `gap`. An element a password manager
  inserts beside the focused input (an in-flow icon root of no size, or an absolutely positioned icon) therefore moves
  nothing; one with an in-flow size of its own still would. Several nodes in the default slot space themselves.
  Regression: `tests/unit/presentation/forms/FocusStability.browser.test.ts`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `label` | `string \| number` | no | — | The label text. Fill the `label` slot instead for richer content (e.g. label + tooltip). |
| `helper` | `string \| number` | no | — | The helper / hint shown beneath the control. Hidden while errors show. |
| `error` | `string \| number` | no | — | The error text — renders only when truthy. Sets `isInvalid` on the form context. On a bound `Field` (`field` set) this is an OVERRIDE: leave it unset and the field's own errors (client + server, all of them) render automatically. |
| `isRequired` | `boolean` | no | `undefined` | The required state (also exposes `isRequired` to the control via context). |
| `isDisabled` | `boolean` | no | `undefined` | The disabled state (also exposes `isDisabled` to the control). |
| `isReadOnly` | `boolean` | no | `undefined` | The read-only state (also exposes `isReadOnly` to the control). |
| `isSkeleton` | `boolean` | no | `undefined` | Keeps the layout; the label, control and helper each draw their own skeleton. An explicit `true` sets `aria-busy`. Defaults to the nearest `DataRegion` first load. |
| `field` | `FieldBinding<TValue>` | no | — | The form field this block shows: its errors render (an `error` prop still overrides them), the form's disabled state locks the control, and the default slot receives it as `field`. Leave unset outside a form. `TValue` is inferred from it (`generic="TValue = never"`). |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(props: { field: FieldBinding<TValue> }): unknown;` | The control. `field` is the bound `field` prop, passed by reference (never a copy), so `v-model="field.value"` writes through; it is `undefined` while `field` is unbound. |
| `label` | `label?(): unknown;` | The label's content, in place of the `label` prop. |
| `helper` | `helper?(): unknown;` | The hint's content, in place of the `helper` prop. |
| `error` | `error?(): unknown;` | The error's content, which marks the control invalid as the `error` prop does. |

## Read-only look

A read-only control (its own `isReadOnly`, or the Field's) takes the disabled look without the disabled semantics: the muted surface and text, a default cursor, no hover border, and a 1px neutral focus ring in place of the brand ring. The control stays focusable, its value stays selectable and copyable, and it never opens a panel, starts a recording or changes. The `readonly:` variant in `index.css` carries the styling: it matches `[readonly]`, `[aria-readonly='true']` and `[data-readonly]`, never a `<button>` or a disabled field as Tailwind's `read-only:` does.

The state reaches assistive technology through a role that allows it, never through an `aria-readonly` the role forbids:

- An input or text area carries the native `readonly` attribute.
- A `combobox` trigger (`SelectPicker`, `MultiSelectPicker`) carries `aria-readonly="true"`. `role="combobox"` on the trigger button, with `aria-haspopup="listbox"`, `aria-expanded` and `aria-controls`, is the APG select-only combobox; it opens on Enter, Space and the arrow keys, and ignores all of them while read-only.
- A `button`, `group`, `img`, `radio` or drop-zone control has no `aria-readonly`, so it carries `data-readonly` for the styling and is described as "Read only" (`Field.readOnly` in the locale catalogue) through `aria-describedby`, beside any helper text. This covers the picker triggers that open a dialog (`DatePicker`, `DateRangePicker`, `TimePicker`, `MonthPicker`, `YearPicker`, `CascaderPicker`, `TreeSelectPicker`, `ColorPicker`, `FontPicker`, `EmojiPickerPopover`), `FilePicker`, `FileUploadPicker`, `KeyboardShortcutPicker`, `IconPicker`, `ColorSwatchPicker`, `GradientPicker`, `SignatureInput` and `RadioInput`.
- A `slider`, `listbox`, `checkbox` and `switch` keep `aria-readonly`, which their roles allow.

Internally, `useFieldControl({ hasReadOnlyHint })` and `ReadOnlyHint` supply the description; a control that needs one renders `ReadOnlyHint` beside itself. Verified by [ReadOnlyState.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyState.browser.test.ts) (inputs and the popover pickers), [ReadOnlyControls.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) (the other controls) and [ReadOnlyAria.dom.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyAria.dom.test.ts), which runs the ARIA validity rules over every public control that takes `isReadOnly`.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [FieldChrome.dom.test.ts](../../../../tests/unit/presentation/forms/FieldChrome.dom.test.ts), [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Behavior

- A control inside a `Field` takes the field's id, `aria-labelledby`, `aria-describedby`, invalid and required state through [UseFieldWiring.ts](../UseFieldWiring.ts), onto the one element that can carry them: the input, the combobox input, the listbox, the switch input or the toggle button. Group-shaped composites (CalendarPicker, RangeCalendarPicker, EditableInput, TransferPicker, ImageEditor) take `id`, `aria-describedby` and (except TransferPicker, which already had it) `aria-labelledby` on a `role="group"` root and mark `data-invalid`, because `aria-invalid` is not allowed on a group. A control that hosts another (SelectPicker with its ListboxPicker, DateInput with its CalendarPicker) claims the field's wiring so the id lands on one element. An explicit `state="invalid"` sets `aria-invalid` on the text controls, with or without a `Field`.

## Bound to a form field

`form.field(path)` hands an engine's field over as data; `Field` renders the chrome from it and gives it back through the default slot. One `FormControlProvider` per field: this `Field`'s own.

```vue
<Field label="Slug" helper="…" is-required :field="form.field('slug')" v-slot="{ field }">
  <TextInput v-model="field.value" @blur="field.onBlur" />
</Field>
```

- Errors: a bound field's `errors` replace the surrounding provider's as the source. They render under the control and set `aria-invalid` and `aria-describedby`; an `error` prop (or `error` slot) still overrides them.
- Lock: the field's `isDisabled` (the form's `isDisabled` option) is OR-ed into the Field's own `isDisabled`, so the control stays locked even with `:is-disabled="false"` on the `Field`. `isRequired` and `isReadOnly` stay props: `Field` never reads the schema.
- Blur is explicit: bind `@blur="field.onBlur"`. A `focusout` on the root would mark a select touched when focus enters its teleported popover, mid-choice, so nothing wires it for you.
- The slot's `field` is typed `FieldBinding<TValue>`: `form.field('slug')` carries the form's `TValues['slug']`, so a `number` field bound into a `string`-only control fails `vue-tsc` (`tests/types/FieldBinding.vue`). A generic component passes through `h()` only with a cast (`h(Field as Component, …)`).
- Without `field` (a hand-written `FormControlProvider` around a `Field`, or none) every value is what it was: id, errors and flags come from that provider.
- Verified by `tests/unit/formsEngine/FieldBinding.dom.test.ts` under both adapters, and `FieldWiring.dom.test.ts` / `ErrorDisplay.dom.test.ts` for the unbound path.

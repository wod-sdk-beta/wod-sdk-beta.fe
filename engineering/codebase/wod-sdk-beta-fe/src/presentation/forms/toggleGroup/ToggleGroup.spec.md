# ToggleGroup

Renders a row of toggle buttons that act at once on the view, such as filters and layout switches: at most one pressed, or any number. Use [RadioGroup](../radioGroup/RadioGroup.spec.md) for an answer a form submits, and `TabsGroup` for tabs over panels.

Source: [ToggleGroup.vue](ToggleGroup.vue).

Public import: `import { ToggleGroup } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The payload is a `ChoiceValue<T, TMultiple>`: `T | null` until `isMultiple` turns it into `ReadonlyArray<T>`. The old `type` prop is gone; the connected pill row is `variant="segmented"`.
- `isMultiple` is fixed for the component's lifetime; its behaviour on a runtime switch is unspecified. To switch, change the component's `key` so it remounts.
- A non-literal `:is-multiple="flag"` (type `boolean`) types the payload as the union `T | null | ReadonlyArray<T>`, so the handler narrows it.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The group's `size`, `itemVariant`, `itemTone`, `isDisabled` and `isReadOnly` reach every item, from `options` or the slot. An item's own `size`, `variant` and `tone` win; disabled and read-only add up, so an item cannot undo the group's.
- A read-only group keeps the selection; its items stay focusable, carry `data-readonly` and are described as "Read only". A surrounding `Field` locks the group the same way, unless the group sets the flag itself.
- Every item is its own tab stop: arrow keys do not move between them. The row mirrors right to left.
- With a `name` it submits the pressed value, an empty string for none, and once per value while `isMultiple`. `form` names the form it belongs to; a disabled group submits nothing and a read-only one keeps its value. A form's reset puts it back to its default.
- Under a coarse pointer each item keeps its box and takes the button's invisible hit area, capped by the group's gap
  so neighbours never share a tap: attached items reach their own box along the row (`--coarse-hit-gap-x: 0`, or
  `-y` in a column), detached ones the box plus their 8px gap and two borders (`10px`). Only the axis the items line
  up on is capped, so a row's items keep a 44px tall reach.

## Props

Inherited contracts: `extends /* @vue-ignore */ ToggleGroupAttributes` -- every attribute and listener of the group
element but `defaultValue` and `onChange`, and the `form` its hidden inputs submit with. These members remain part of the component surface.

| Prop            | Type                               | Required | Default        | Meaning                                                                                                                                                                                                                                                                                                                                             |
| --------------- | ---------------------------------- | -------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isMultiple`    | `boolean & TMultiple`              | no       | `false`        | The multi-select state — the value becomes an array and each press toggles its item.                                                                                                                                                                                                                                                                |
| `modelValue`    | `ChoiceValue<T, TMultiple>`        | no       | `undefined`    | The controlled value — `T \| null` in single mode, `ReadonlyArray<T>` in multiple mode.                                                                                                                                                                                                                                                             |
| `defaultValue`  | `ChoiceValue<T, TMultiple>`        | no       | `undefined`    | The uncontrolled initial value. Ignored once `modelValue` is set.                                                                                                                                                                                                                                                                                   |
| `orientation`   | `Orientation`                      | no       | `'horizontal'` | The layout axis of the button row/column.                                                                                                                                                                                                                                                                                                           |
| `isAttached`    | `boolean`                          | no       | `true`         | The attached state — collapses inner radii into a connected row/column.                                                                                                                                                                                                                                                                             |
| `variant`       | `ToggleGroupVariant`               | no       | `'default'`    | The visual style. - `default` — standard button row/column (borders + attached radii). - `segmented` — iOS-style connected pill row on a muted track; the active segment lifts to a `background` surface. Forces `isAttached`. - `pill` — individually-separated rounded pills (each item its own detached pill). Forces detached (never attaches). |
| `hasEqualWidth` | `boolean`                          | no       | `false`        | Lays items out as equal-width tiles (each `flex-1 basis-0`), for an icon category strip where every cell shares the row width.                                                                                                                                                                                                                      |
| `isSkeleton`    | `boolean`                          | no       | `undefined`    | Keeps every segment's box and draws its label as a bar; a segmented track lifts every segment. Defaults to the nearest `DataRegion` first load.                                                                                                                                                                                                     |
| `options`       | `ReadonlyArray<ToggleGroupOption>` | no       | `undefined`    | The items to render, one [`ToggleGroupItem`](ToggleGroupItem.spec.md) each, before any items in the default slot: `{ value, label, count?, icon?, isDisabled? }`.                                                                                                                                                                                   |
| `size`          | `Size`                             | no       | `undefined`    | The size of every item with none of its own.                                                                                                                                                                                                                                                                                                        |
| `itemVariant`   | `ChoiceVariant`                    | no       | `undefined`    | The surface of every item with none of its own, by its `ButtonVariant` member.                                                                                                                                                                                                                                                                      |
| `itemTone`      | `ColorTone`                        | no       | `undefined`    | The tone of every item with none of its own.                                                                                                                                                                                                                                                                                                        |
| `isDisabled`    | `boolean`                          | no       | `undefined`    | Disables every item; falls back to the field.                                                                                                                                                                                                                                                                                                       |
| `isReadOnly`    | `boolean`                          | no       | `undefined`    | Keeps the selection and refuses changes on every item; falls back to the field.                                                                                                                                                                                                                                                                     |
| `name`          | `string`                           | no       | —              | The name the form submits the pressed value under, once per value while `isMultiple`.                                                                                                                                                                                                                                                               |

`options` items carry an optional `count` (a muted tabular figure after the label, part of the accessible name) and `icon`; see [ToggleGroupItem](ToggleGroupItem.spec.md). A group with no `options` renders exactly as before.

For compact pills, give each `ToggleInput` an accessible name with `aria-label`, a visible icon, and a label span with
`data-toggle-label`. The label stays inline on the pressed pill and on touch devices. With a pointer it also appears
below inactive pills on hover or keyboard focus, without moving the other pills.

## Emits

| Event               | Signature                                                  | Meaning                                                                                               |
| ------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: ChoiceValue<T, TMultiple>];` | Fires when the reader changes the selection — `T \| null` in single mode, the array in multiple mode. |

## Slots

| Slot      | Signature             | Meaning                                                                                 |
| --------- | --------------------- | --------------------------------------------------------------------------------------- |
| `default` | `default(): unknown;` | The `ToggleInput` or `ToggleGroupItem` children whose selection this group coordinates. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Reset regressions: [CompositeReset.dom.test.ts](../../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts).
- Size and locks handed to the items: [ChoiceProps.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceProps.dom.test.ts), [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts).
- Outer corners of an attached row: [ChoiceInputs.browser.test.ts](../../../../tests/unit/presentation/forms/ChoiceInputs.browser.test.ts).
- `options` with count and icon: [ToggleGroupItems.dom.test.ts](../../../../tests/unit/presentation/forms/ToggleGroupItems.dom.test.ts).

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

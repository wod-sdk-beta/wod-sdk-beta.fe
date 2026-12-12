# ToggleGroup

Renders a row of toggle buttons sharing one selection — at most one active, or any number.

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
- Under a coarse pointer each item keeps its box and takes the button's invisible hit area, capped by the group's gap
  so neighbours never share a tap: attached items reach their own box along the row (`--coarse-hit-gap-x: 0`, or
  `-y` in a column), detached ones the box plus their 8px gap and two borders (`10px`). Only the axis the items line
  up on is capped, so a row's items keep a 44px tall reach.

## Props

Inherited contracts: `extends /* @vue-ignore */ Omit<
HTMLAttributes,
'defaultValue' | 'onChange'

> `. These members remain part of the component surface.

| Prop           | Type                        | Required | Default                           | Meaning                                                                                                                                                                                                                                                                                                                                             |
| -------------- | --------------------------- | -------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isMultiple`   | `boolean & TMultiple`       | no       | `false`                           | The multi-select state — the value becomes an array and each press toggles its item.                                                                                                                                                                                                                                                                |
| `modelValue`   | `ChoiceValue<T, TMultiple>` | no       | `undefined`                       | The controlled value — `T \| null` in single mode, `ReadonlyArray<T>` in multiple mode.                                                                                                                                                                                                                                                             |
| `defaultValue` | `ChoiceValue<T, TMultiple>` | no       | `undefined`                       | The uncontrolled initial value. Ignored once `modelValue` is set.                                                                                                                                                                                                                                                                                   |
| `orientation`  | `Orientation`               | no       | `OrientationValue.Horizontal`     | The layout axis of the button row/column.                                                                                                                                                                                                                                                                                                           |
| `isAttached`   | `boolean`                   | no       | `true`                            | The attached state — collapses inner radii into a connected row/column.                                                                                                                                                                                                                                                                             |
| `variant`      | `ToggleGroupVariant`        | no       | `ToggleGroupVariantValue.Default` | The visual style. - `default` — standard button row/column (borders + attached radii). - `segmented` — iOS-style connected pill row on a muted track; the active segment lifts to a `background` surface. Forces `isAttached`. - `pill` — individually-separated rounded pills (each item its own detached pill). Forces detached (never attaches). |

| `itemRole` | `ToggleItemRole` | no | `ToggleItemRoleValue.Group` | The ARIA role wiring. - `group` (default) — `role="group"` of independent toggle buttons. - `tab` — opt into tablist semantics: root renders `role="tablist"` and each item `role="tab"` + `aria-selected`. Pairs naturally with single-select. |
| `equalWidth` | `boolean` | no | `false` | The equal-width state — lays items out as equal-width tiles (each `flex-1 basis-0`) for an icon category strip where every cell should share the row width. Additive; the default keeps intrinsic item widths. |
| `isSkeleton` | `boolean` | no | `undefined` | Keeps every segment's box and draws its label as a bar; a segmented track lifts every segment. Defaults to the nearest `DataRegion` first load. |
| `options` | `ReadonlyArray<ToggleGroupOption>` | no | `undefined` | The items to render, one [`ToggleGroupItem`](ToggleGroupItem.spec.md) each, before any items in the default slot: `{ value, label, count?, icon?, isDisabled? }`. |
| `itemVariant` | `ToggleInputVariant` | no | `undefined` | The press-state surface style of the `options` items. Items in the slot choose their own. |
| `itemTone` | `ColorTone` | no | `undefined` | The semantic tone of the `options` items. Items in the slot choose their own. |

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
- `options` with count and icon: [ToggleGroupItems.dom.test.ts](../../../../tests/unit/presentation/forms/ToggleGroupItems.dom.test.ts).

- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

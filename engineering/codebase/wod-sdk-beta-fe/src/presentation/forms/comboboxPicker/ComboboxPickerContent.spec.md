# ComboboxPickerContent

Renders the panel below the box: the root's `options` as rows, or the rows in its slot.

Source: [ComboboxPickerContent.vue](ComboboxPickerContent.vue).

Public import: `import { ComboboxPickerContent } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `ComboboxPicker`. With no default slot it draws the options that match, through the `option` slot when there is one, and a text for none.
- The panel is anchored to the box and at least as wide. It lies on the `z-popover` layer, above a modal it opens in, and leaves after its exit animation.
- The picked row is highlighted and in sight when the panel opens, else the first one; a search, and a highlighted row that leaves, move the highlight to the first. The focus stays in the box, also while the mouse picks.
- The panel takes the name of the box, set on the root or on the `ComboboxPickerInput`.
- It closes on Escape, on a press outside, and when the focus leaves the box for something outside the panel. Attributes and `class` reach the panel.

## Props

| Prop        | Type               | Required | Default                   | Meaning                                       |
| ----------- | ------------------ | -------- | ------------------------- | --------------------------------------------- |
| `placement` | `Placement`        | no       | the root's, else `bottom` | The side of the box the panel opens on.       |
| `offset`    | `number`           | no       | `6`                       | The gap between the box and the panel, in px. |
| `variant`   | `SurfaceVariant`   | no       | `raised`                  | The visual recipe.                            |
| `tone`      | `Tone`             | no       | —                         | The color tone the recipe is tinted with.     |
| `radius`    | `SurfaceRadius`    | no       | —                         | The corner rounding.                          |
| `padding`   | `SurfacePadding`   | no       | `xs`                      | The inner spacing step.                       |
| `elevation` | `SurfaceElevation` | no       | —                         | The shadow depth.                             |

## Emits

None declared.

## Slots

| Slot      | Signature                                           | Meaning                                                                                                       |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                               | The rows, already narrowed by the caller: `ComboboxPickerItem` and the `ListboxPicker` group, rule and empty. |
| `option`  | `option?(props: { option: PickerOption }): unknown` | Replaces the content of a row drawn from the root's `options`.                                                |

## Exposed handle

No explicit exposed handle.

## Verification

- [ComboboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts), [ComboboxPicker.browser.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.browser.test.ts), [PickerLongList.browser.test.ts](../../../../tests/unit/presentation/forms/PickerLongList.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

# SelectPickerContent

Renders the panel below the trigger: the root's `options` as rows, or the rows in its slot.

Source: [SelectPickerContent.vue](SelectPickerContent.vue).

Public import: `import { SelectPickerContent } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `SelectPicker`. With no default slot it draws the root's `options`, through the `option` slot when there is one.
- Picking an option closes the panel; the picked one closes it without a change.
- While the panel is closed, a default slot also mounts on the client into a detached element: each `SelectPickerItem` registers its label and renders nothing, so the trigger labels the selection. That is skipped while the root's `options` label the selection, and it stops if the slot throws.
- Attributes and `class` reach the panel. `hasTriggerWidth` locks it to the trigger's width and truncates the text of a row: the first child of a slotted one.
- The search box keeps the focus while the arrows, Home, End, Page Up, Page Down and Enter work the list. Held with Shift, Ctrl, Alt or Meta they stay in the box, to select text there.

## Props

| Prop                | Type               | Required | Default                   | Meaning                                                              |
| ------------------- | ------------------ | -------- | ------------------------- | -------------------------------------------------------------------- |
| `variant`           | `SurfaceVariant`   | no       | —                         | The visual recipe.                                                   |
| `tone`              | `Tone`             | no       | —                         | The color tone the recipe is tinted with.                            |
| `radius`            | `SurfaceRadius`    | no       | —                         | The corner rounding.                                                 |
| `padding`           | `SurfacePadding`   | no       | `none`                    | The inner spacing step.                                              |
| `elevation`         | `SurfaceElevation` | no       | —                         | The shadow depth.                                                    |
| `isSearchable`      | `boolean`          | no       | `false`                   | Whether the panel has a search box over its rows.                    |
| `searchPlaceholder` | `string`           | no       | `"Search…"`, localized    | The search box's placeholder and accessible name.                    |
| `noResultsLabel`    | `string \| number` | no       | `"No results"`, localized | The text shown when the search matches nothing.                      |
| `hasTriggerWidth`   | `boolean`          | no       | `false`                   | Whether the panel is as wide as the trigger and truncates long rows. |

## Emits

None declared.

## Slots

| Slot      | Signature                                           | Meaning                                                                                                         |
| --------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                               | The rows, in place of the root's `options`: `SelectPickerItem`, `ListboxPickerGroup`, `ListboxPickerSeparator`. |
| `option`  | `option?(props: { option: PickerOption }): unknown` | Replaces the content of a row drawn from the root's `options`.                                                  |

## Exposed handle

No explicit exposed handle.

## Verification

- [SelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts), [OptionPick.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPick.dom.test.ts), [SelectPickerWidth.browser.test.ts](../../../../tests/unit/presentation/forms/SelectPickerWidth.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

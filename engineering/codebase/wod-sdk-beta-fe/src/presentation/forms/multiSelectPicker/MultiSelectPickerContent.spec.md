# MultiSelectPickerContent

Renders the panel below the trigger: the root's `options` as rows to toggle, or the rows in its slot.

Source: [MultiSelectPickerContent.vue](MultiSelectPickerContent.vue).

Public import: `import { MultiSelectPickerContent } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `MultiSelectPicker`. With no default slot it draws the root's `options`, through the `option` slot when there is one.
- The rows, the search, the detached mount while closed and `hasTriggerWidth` work as in [SelectPickerContent](../selectPicker/SelectPickerContent.spec.md); a pick keeps the panel open.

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

| Slot      | Signature                                           | Meaning                                                                                                 |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                               | The rows, in place of the root's `options`: `MultiSelectPickerItem`, `ListboxPickerGroup`, a separator. |
| `option`  | `option?(props: { option: PickerOption }): unknown` | Replaces the content of a row drawn from the root's `options`.                                          |

## Exposed handle

No explicit exposed handle.

## Verification

- [MultiSelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

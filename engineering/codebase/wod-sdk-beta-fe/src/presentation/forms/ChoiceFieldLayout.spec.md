# ChoiceFieldLayout

Renders one clickable `<label>` holding a choice control, its label text and an optional description.

Source: [ChoiceFieldLayout.vue](ChoiceFieldLayout.vue). Internal: not exported from the package.

## Contract

- The `<label>` points at `inputId`, so the whole row is the click target; `labelId` and `descriptionId` are the ids the
  control is named and described by.
- Under a coarse pointer the row keeps its box and takes an invisible hit area of at least 44px (`CoarseHitArea`).
- A read-only row shows the default cursor. `rowClass` merges over the row's classes.

## Props

| Prop                                  | Type                      | Required | Meaning                                                    |
| ------------------------------------- | ------------------------- | -------- | ---------------------------------------------------------- |
| `inputId`, `labelId`, `descriptionId` | `string`                  | yes      | The control's, the label text's and the description's ids. |
| `label`                               | `string \| number`        | no       | The label text; the `label` slot replaces it.              |
| `description`                         | `string \| number`        | no       | The description; the `description` slot replaces it.       |
| `hasDescription`                      | `boolean`                 | yes      | Whether the description renders.                           |
| `isReadOnly`                          | `boolean`                 | no       | The default cursor of a control that refuses changes.      |
| `rowClass`                            | `HTMLAttributes['class']` | no       | Classes of the row.                                        |

## Slots

`control` (the checkbox, radio or switch), `label`, `description`.

## Verification

- Exercised through `CheckboxField`, `RadioField` and `SwitchField`: [ChoiceNames.dom.test.ts](../../../tests/unit/presentation/forms/ChoiceNames.dom.test.ts).

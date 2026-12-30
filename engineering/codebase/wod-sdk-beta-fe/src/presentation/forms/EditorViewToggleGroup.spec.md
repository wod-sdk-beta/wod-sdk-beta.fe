# EditorViewToggleGroup

Renders the segmented switch between an editor's views, usable while the editor itself is locked.

Source: [EditorViewToggleGroup.vue](EditorViewToggleGroup.vue).

Internal: not exported.

## Contract

- A group of toggle buttons, one always pressed; a second press on it does nothing.
- It ignores the locks of the surrounding field: another view changes no value.

## Props

| Prop         | Type                                 | Required | Default | Meaning                            |
| ------------ | ------------------------------------ | -------- | ------- | ---------------------------------- |
| `modelValue` | `T`                                  | yes      | —       | The view on show.                  |
| `options`    | `ReadonlyArray<EditorViewOption<T>>` | yes      | —       | The views, in display order.       |
| `label`      | `string`                             | yes      | —       | The accessible name of the switch. |

## Emits

| Event               | Payload     | Meaning                                   |
| ------------------- | ----------- | ----------------------------------------- |
| `update:modelValue` | `[view: T]` | Fires when the reader picks another view. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [TextEditors.dom.test.ts](../../../tests/unit/presentation/forms/TextEditors.dom.test.ts).

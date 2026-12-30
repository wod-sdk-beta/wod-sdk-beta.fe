# ReactionPicker

Renders a toolbar of emoji toggles, plus a `+` that hands off to a fuller picker.

Source: [ReactionPicker.vue](ReactionPicker.vue).

Public import: `import { ReactionPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The pressed emoji are one model: `modelValue` / `update:modelValue`, seeded by `defaultValue`. A press adds the emoji,
  a second press releases it. With a `name` the form gets each pressed emoji once; a form's reset puts the default back.
- The root is a `role="toolbar"` with one tab stop: the arrow keys move it (mirrored right to left), Home and End jump,
  and focus arriving by pointer moves it too. Each button says whether it is pressed through `aria-pressed`.
- `onMore` renders the trailing `+` button. It is a prop, not an emit: Vue strips a declared emit's listener from the
  attributes, so the component could not tell whether to draw the button.
- A surrounding `Field` hands it the id, label, description, invalid, disabled and read-only state. Disabled buttons
  leave the tab order. A read-only toolbar stays focusable, refuses presses and `onMore`, carries `data-readonly` and is
  described as "Read only", since a toolbar has no `aria-readonly`.
- Automatic attribute inheritance is disabled; `class` and the other attributes reach the toolbar.

## Props

| Prop           | Type                    | Required | Default                | Meaning                                                                               |
| -------------- | ----------------------- | -------- | ---------------------- | ------------------------------------------------------------------------------------- |
| `emojis`       | `ReadonlyArray<string>` | no       | seven common reactions | The emoji offered as buttons.                                                         |
| `modelValue`   | `ReadonlyArray<string>` | no       | —                      | The pressed emoji, controlled: the `v-model` target.                                  |
| `defaultValue` | `ReadonlyArray<string>` | no       | `[]`                   | The initially pressed emoji when uncontrolled.                                        |
| `onMore`       | `() => void`            | no       | —                      | Opens the full picker from the trailing button, which renders only with this handler. |
| `size`         | `'sm' \| 'md'`          | no       | `'md'`                 | The button size.                                                                      |
| `id`           | `string`                | no       | field's                | The id of the toolbar.                                                                |
| `isDisabled`   | `boolean`               | no       | field's                | The disabled state.                                                                   |
| `isReadOnly`   | `boolean`               | no       | field's                | Keeps the pressed emoji and refuses changes.                                          |
| `name`         | `string`                | no       | —                      | The name the form submits each pressed emoji under.                                   |

## Emits

| Event               | Signature                                              | Meaning                                             |
| ------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: ReadonlyArray<string>];` | Fires when the reader presses or releases an emoji. |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
- Toolbar keys: [Pickers.dom.test.ts](../../../../tests/unit/presentation/forms/Pickers.dom.test.ts). Model and locks: [ChoiceProps.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceProps.dom.test.ts).

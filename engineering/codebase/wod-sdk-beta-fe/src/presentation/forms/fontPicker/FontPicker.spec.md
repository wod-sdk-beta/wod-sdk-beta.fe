# FontPicker

Renders a searchable picker of font families whose rows and closed control show each one in its own face.

Source: [FontPicker.vue](FontPicker.vue).

Public import: `import { FontPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Built on [SelectPicker](../selectPicker/SelectPicker.spec.md): a pick, the search and the keys work as there.
- The value is a CSS `font-family`. An uncontrolled picker starts at the first of `fonts`; a value no font has shows the `placeholder`.
- The closed control shows the picked font in its own face, and each row a sample in its own: the font's `sample`, else `previewText`.
- The control is as wide as its name and at least `14rem`; `class` and attributes reach it.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the family. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for `defaultValue`, else the value it started with.

## Props

| Prop           | Type                        | Required | Default                     | Meaning                                                                                          |
| -------------- | --------------------------- | -------- | --------------------------- | ------------------------------------------------------------------------------------------------ |
| `modelValue`   | `string`                    | no       | —                           | The picked font family, controlled. The `v-model` binding target.                                |
| `defaultValue` | `string`                    | no       | the first of `fonts`        | The initial font family when uncontrolled.                                                       |
| `fonts`        | `ReadonlyArray<FontOption>` | no       | {@link BuiltInFonts}        | The fonts to offer.                                                                              |
| `placeholder`  | `string`                    | no       | `"Select font…"`, localized | The text of the closed control while no font has the value.                                      |
| `previewText`  | `string`                    | no       | —                           | The sample each row shows in its own face, unless the font carries one. Localized.               |
| `size`         | `InputSize`          | no       | `md`                        | The size of the closed control.                                                                  |
| `isDisabled`   | `boolean`                   | no       | —                           | The disabled state. Falls back to the surrounding field's state.                                 |
| `isReadOnly`   | `boolean`                   | no       | —                           | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. |
| `isRequired`   | `boolean`                   | no       | —                           | The required state. Falls back to the surrounding field's state.                                 |
| `isInvalid`    | `boolean`                   | no       | —                           | The invalid state. Falls back to the surrounding field's state.                                  |
| `name`         | `string`                    | no       | —                           | The hidden input name submitted with the form; the input carries the family.                     |
| `id`           | `string`                    | no       | —                           | The closed control's id. Auto-filled from `Field` context when omitted.                          |

## Emits

| Event               | Payload            | Meaning                                                                  |
| ------------------- | ------------------ | ------------------------------------------------------------------------ |
| `update:modelValue` | `[family: string]` | Fires when the reader picks a font, with its family: the `v-model` half. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [Pickers.dom.test.ts](../../../../tests/unit/presentation/forms/Pickers.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

# EmojiSizePicker

Renders the sizes of an emoji as a row of tiles, each previewing the emoji at its size.

Source: [EmojiSizePicker.vue](EmojiSizePicker.vue).

Public import: `import { EmojiSizePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is always controlled: a ratio of the host's width. The tile within 0.001 of it is pressed.
- Inside a `Field` the root is the group its label names; the tiles take only the locks.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included.
- A form reset asks for `DefaultEmojiSize`.

## Props

| Prop              | Type      | Required | Default | Meaning                                                                                           |
| ----------------- | --------- | -------- | ------- | ------------------------------------------------------------------------------------------------- |
| `glyph`           | `string`  | yes      | —       | The emoji each tile previews at its size.                                                         |
| `modelValue`      | `number`  | no       | —       | The current size as a share of the host's width, always controlled. The `v-model` binding target. |
| `size`            | `Size`    | no       | —       | The tiles' size. Default `sm`.                                                                    |
| `maxPreviewGlyph` | `number`  | no       | `24`    | The greatest font size of a preview, in pixels, so none is clipped by its tile. Default `24`.     |
| `isDisabled`      | `boolean` | no       | —       | Disables every tile. Falls back to the surrounding field's `isDisabled`.                          |
| `isReadOnly`      | `boolean` | no       | —       | Keeps the size but blocks changes. Falls back to the surrounding field's `isReadOnly`.            |
| `id`              | `string`  | no       | —       | The root's id. Default the surrounding field's.                                                   |

## Emits

| Event               | Payload           | Meaning                                                                       |
| ------------------- | ----------------- | ----------------------------------------------------------------------------- |
| `update:modelValue` | `[ratio: number]` | Fires when the reader picks another size, with its ratio. The `v-model` half. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [EmojiSizePicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiSizePicker.dom.test.ts), [FieldWiring.dom.test.ts](../../../../tests/unit/presentation/forms/FieldWiring.dom.test.ts).

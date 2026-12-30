# CategoryNav

Renders the emoji categories as a group of toggle buttons, one of them always pressed.

Source: [CategoryNav.vue](CategoryNav.vue).

Internal: not exported.

## Contract

- One category is always pressed; a second press on it does nothing.
- An icon of the strip is named by its category, in the page's language (`CategoryNav.{key}`).

## Props

| Prop         | Type                 | Required | Default | Meaning                                                                                      |
| ------------ | -------------------- | -------- | ------- | -------------------------------------------------------------------------------------------- |
| `variant`    | `CategoryNavVariant` | yes      | —       | The layout: a segmented strip of icons, or pills with words.                                 |
| `modelValue` | `CategoryKey`        | yes      | —       | The shown category, always controlled. The `v-model` binding target.                         |
| `size`       | `ControlSize`        | yes      | —       | The size of the strip or the pills.                                                          |
| `iconSize`   | `number`             | no       | —       | The strip's icon size, in pixels. Default 55% of the strip's height, as a glyph in its tile. |

## Emits

| Event               | Payload                   | Meaning                                       |
| ------------------- | ------------------------- | --------------------------------------------- |
| `update:modelValue` | `[category: CategoryKey]` | Fires when the reader picks another category. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [EmojiPicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiPicker.dom.test.ts).

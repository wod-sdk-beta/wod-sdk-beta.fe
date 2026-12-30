# EmojiPickerPopover

Renders a button that opens an `EmojiPicker` in a popover and closes it on a pick.

Source: [EmojiPickerPopover.vue](EmojiPickerPopover.vue).

Public import: `import { EmojiPickerPopover } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is always controlled; the open state is controlled through `v-model:open` or seeded by `defaultOpen`.
- A pick closes the popover; None leaves it open.
- The built-in trigger carries the field's id, name, description and state. A custom `trigger` takes the popover wiring and the read-only marks only.
- Disabled, the trigger cannot be pressed. Read-only, it takes focus, says "Read only" and opens nothing.
- A form reset closes the popover and asks for the emoji it started with, `null` when it started with none.

## Props

| Prop                                | Type                        | Required | Default            | Meaning                                                                                                   |
| ----------------------------------- | --------------------------- | -------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| `modelValue`                        | `EmojiCatalogEntry \| null` | no       | —                  | The current emoji, or `null` for none, always controlled. The `v-model` binding target.                   |
| `storage`                           | `StorageBroker`             | yes      | —                  | The storage of the recently used emoji: `localStorageBroker`, `memoryBroker()` or one of your own.        |
| `categoryNavVariant`                | `CategoryNavVariant`        | no       | —                  | The layout of the category switch. Default `strip`.                                                       |
| `size`                              | `EmojiPickerSizeInput`      | no       | —                  | One size for every element, or a size per element: `{ search, nav, tile, icon }`. Default `md`.           |
| `tileShape`                         | `EmojiTileShape`            | no       | —                  | The tiles' frame. Default `rounded`.                                                                      |
| `rowCount`                          | `number`                    | no       | —                  | The height of the scrolling grid, in tile rows. Default `6`.                                              |
| `label`                             | `string`                    | no       | —                  | The heading above the picker. Default `"Emoji"`, localized.                                               |
| `showFirstCategoryWhenRecentsEmpty` | `boolean`                   | no       | —                  | Whether a picker with no recent emoji opens on the first category instead. Default `false`.               |
| `scrollThumbColor`                  | `string`                    | no       | —                  | The scrollbar thumb's CSS color. Default `var(--color-border-strong)`.                                    |
| `placement`                         | `Placement`                 | no       | `Placement.Bottom` | The panel's side and alignment against the trigger. Default `bottom`.                                     |
| `open`                              | `boolean`                   | no       | —                  | The open state, controlled. The `v-model:open` binding target.                                            |
| `defaultOpen`                       | `boolean`                   | no       | `false`            | The initial open state when uncontrolled. Default `false`.                                                |
| `isDisabled`                        | `boolean`                   | no       | —                  | Disables the trigger. Falls back to the surrounding field's `isDisabled`.                                 |
| `isReadOnly`                        | `boolean`                   | no       | —                  | Keeps the emoji but blocks changes: the trigger takes focus and opens nothing. Falls back to the field's. |
| `id`                                | `string`                    | no       | —                  | The built-in trigger's id. Default the surrounding field's.                                               |

## Emits

| Event               | Payload                              | Meaning                                                                |
| ------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `update:modelValue` | `[entry: EmojiCatalogEntry \| null]` | Fires when the reader picks an emoji or clears it. The `v-model` half. |
| `update:open`       | `[open: boolean]`                    | Fires when the popover opens or closes. The `v-model:open` half.       |

## Slots

| Slot      | Props | Meaning                                                                                               |
| --------- | ----- | ----------------------------------------------------------------------------------------------------- |
| `trigger` | —     | A custom trigger: one focusable element, which takes the popover wiring and the read-only marks only. |

## Exposed handle

None.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [EmojiPicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiPicker.dom.test.ts), [ReadOnlyAria.dom.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyAria.dom.test.ts), [ReadOnlyControls.browser.test.ts](../../../../tests/unit/presentation/forms/ReadOnlyControls.browser.test.ts) (read-only look).

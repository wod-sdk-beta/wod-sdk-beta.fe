# EmojiPicker

Renders a searchable catalog of emoji by category, with the reader's recent ones first.

Source: [EmojiPicker.vue](EmojiPicker.vue).

Public import: `import { EmojiPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is always controlled: a pick emits the catalog entry, None emits `null`, and the owner decides.
- The catalog (about 190 kB) loads as the picker mounts, apart from the picker's own code. The grid says so meanwhile, at its full height; the recents need no catalog. After a failed load the next category or keyword tries again.
- A pick is stored in the recents through `storage`; a picker opens on them, or on the first category while they are empty and `showFirstCategoryWhenRecentsEmpty`.
- The root is a group, named by the field, the caller or its own heading. Its search, categories and tiles take only the locks.
- Disabled or read-only, by its own prop or the surrounding `Field`, no path changes the value, a forced event included.
- A form reset asks for the emoji it started with, `null` when it started with none.

## Props

| Prop                                | Type                        | Required | Default                    | Meaning                                                                                            |
| ----------------------------------- | --------------------------- | -------- | -------------------------- | -------------------------------------------------------------------------------------------------- |
| `modelValue`                        | `EmojiCatalogEntry \| null` | no       | —                          | The current emoji, or `null` for none, always controlled. The `v-model` binding target.            |
| `storage`                           | `StorageBroker`             | yes      | —                          | The storage of the recently used emoji: `localStorageBroker`, `memoryBroker()` or one of your own. |
| `categoryNavVariant`                | `CategoryNavVariant`        | no       | `CategoryNavVariant.Strip` | The layout of the category switch. Default `strip`.                                                |
| `size`                              | `EmojiPickerSizeInput`      | no       | —                          | One size for every element, or a size per element: `{ search, nav, tile, icon }`. Default `md`.    |
| `tileShape`                         | `EmojiTileShape`            | no       | `EmojiTileShape.Rounded`   | The tiles' frame. Default `rounded`.                                                               |
| `rowCount`                          | `number`                    | no       | `6`                        | The height of the scrolling grid, in tile rows. Default `6`.                                       |
| `label`                             | `string`                    | no       | `'Emoji'`, localized       | The heading above the picker. Default `"Emoji"`, localized.                                        |
| `showFirstCategoryWhenRecentsEmpty` | `boolean`                   | no       | `false`                    | Whether a picker with no recent emoji opens on the first category instead. Default `false`.        |
| `scrollThumbColor`                  | `string`                    | no       | —                          | The scrollbar thumb's CSS color. Default `var(--color-border-strong)`.                             |
| `isDisabled`                        | `boolean`                   | no       | —                          | Disables the whole picker. Falls back to the surrounding field's `isDisabled`.                     |
| `isReadOnly`                        | `boolean`                   | no       | —                          | Keeps the emoji but blocks changes. Falls back to the surrounding field's `isReadOnly`.            |
| `id`                                | `string`                    | no       | —                          | The root's id. Default the surrounding field's.                                                    |

## Emits

| Event               | Payload                              | Meaning                                                                |
| ------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `update:modelValue` | `[entry: EmojiCatalogEntry \| null]` | Fires when the reader picks an emoji or clears it. The `v-model` half. |

## Slots

None declared.

## Parts

[CategoryNav](CategoryNav.spec.md), [EmojiGrid](EmojiGrid.spec.md) and its [EmojiTile](EmojiTile.spec.md)s. `useEmojiPicker` runs the same state for a layout of your own: `isLoading` and `hasLoadError` report the catalog.

## Exposed handle

None.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [EmojiPicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiPicker.dom.test.ts), [FieldWiring.dom.test.ts](../../../../tests/unit/presentation/forms/FieldWiring.dom.test.ts).

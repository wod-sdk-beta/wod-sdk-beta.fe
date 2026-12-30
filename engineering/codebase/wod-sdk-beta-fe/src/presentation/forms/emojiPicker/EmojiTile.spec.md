# EmojiTile

Renders one emoji as an option of the grid's listbox.

Source: [EmojiTile.vue](EmojiTile.vue).

Internal: not exported.

## Contract

- A native button with the `option` role; the grid gives one tile the tab stop.
- Read-only, it takes focus and emits nothing.

## Props

| Prop         | Type                | Required | Default | Meaning                                           |
| ------------ | ------------------- | -------- | ------- | ------------------------------------------------- |
| `entry`      | `EmojiCatalogEntry` | yes      | —       | The emoji.                                        |
| `isSelected` | `boolean`           | yes      | —       | Whether this emoji is the current one.            |
| `size`       | `ControlSize`       | yes      | —       | The tile size.                                    |
| `shape`      | `EmojiTileShape`    | yes      | —       | The tile's frame.                                 |
| `isActive`   | `boolean`           | yes      | —       | Whether this tile holds the grid's one tab stop.  |
| `isDisabled` | `boolean`           | no       | —       | Disables the tile.                                |
| `isReadOnly` | `boolean`           | no       | —       | Keeps the look of the value but refuses the pick. |

## Emits

| Event    | Payload                      | Meaning                                 |
| -------- | ---------------------------- | --------------------------------------- |
| `select` | `[entry: EmojiCatalogEntry]` | Fires when the reader picks this emoji. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [EmojiPicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiPicker.dom.test.ts).

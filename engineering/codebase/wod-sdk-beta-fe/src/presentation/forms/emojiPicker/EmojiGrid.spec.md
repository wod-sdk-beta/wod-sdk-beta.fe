# EmojiGrid

Renders emoji as a `listbox` of tiles with one tab stop, keeping only the rows near the view in the DOM.

Source: [EmojiGrid.vue](EmojiGrid.vue).

Internal: not exported.

## Contract

- A `listbox` with one tab stop. The arrows follow the columns and the reading direction, Home and End reach the ends, and a pointer moves the stop too.
- Only the rows near the view are in the DOM, and the row with the tab stop. Each tile tells its place through `aria-posinset` and `aria-setsize`.
- Another list returns the stop and the scroll to the start; a focused tile hands the keyboard to the first one.
- Without tiles its text stands in a box as tall as the grid and is a `status`, so a panel keeps its size and place while the emoji load, fail to or match nothing.
- The column count follows the width; a server renders six.

## Props

| Prop               | Type                               | Required | Default | Meaning                                                                                        |
| ------------------ | ---------------------------------- | -------- | ------- | ---------------------------------------------------------------------------------------------- |
| `emojis`           | `ReadonlyArray<EmojiCatalogEntry>` | yes      | —       | The emoji, in display order. Another list moves the tab stop and the scroll back to its start. |
| `selectedGlyph`    | `string \| null`                   | yes      | —       | The current emoji's glyph, or `null` for none.                                                 |
| `size`             | `ControlSize`                      | yes      | —       | The tile size.                                                                                 |
| `shape`            | `EmojiTileShape`                   | yes      | —       | The tiles' frame.                                                                              |
| `viewportRows`     | `number`                           | yes      | —       | The height of the scrolling box, in tile rows.                                                 |
| `emptyLabel`       | `string`                           | yes      | —       | The text shown in place of the tiles while there are none.                                     |
| `isLoading`        | `boolean`                          | no       | —       | Whether the emoji are still on their way.                                                      |
| `scrollThumbColor` | `string`                           | no       | —       | The scrollbar thumb's CSS color. Default `var(--color-border-strong)`.                         |
| `isDisabled`       | `boolean`                          | no       | —       | Disables every tile.                                                                           |
| `isReadOnly`       | `boolean`                          | no       | —       | Keeps the tiles reachable but refuses the pick.                                                |

## Emits

| Event    | Payload                      | Meaning                               |
| -------- | ---------------------------- | ------------------------------------- |
| `select` | `[entry: EmojiCatalogEntry]` | Fires when the reader picks an emoji. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [EmojiPicker.dom.test.ts](../../../../tests/unit/presentation/forms/EmojiPicker.dom.test.ts).

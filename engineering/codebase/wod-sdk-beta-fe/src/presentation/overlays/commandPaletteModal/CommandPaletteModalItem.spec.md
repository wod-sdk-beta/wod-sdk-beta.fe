# CommandPaletteModalItem

Renders one command of the palette while the search keeps it.

Source: [CommandPaletteModalItem.vue](CommandPaletteModalItem.vue).

Public import: `import { CommandPaletteModalItem } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within `CommandPaletteModal`; a compound part is not an independent root.
- Enter on the highlighted item and a click both fire `select`, then close the palette unless `canCloseOnSelect` is false. A palette that is closing takes no pick.
- An item the search leaves out is not rendered. A disabled one stays visible and out of the reach of keys and pointer.
- Attributes and `class` reach the option; a prevented `click` picks nothing.

## Props

| Prop               | Type      | Required | Default | Meaning                                                                         |
| ------------------ | --------- | -------- | ------- | ------------------------------------------------------------------------------- |
| `value`            | `string`  | yes      | —       | The item's value.                                                               |
| `searchText`       | `string`  | no       | `value` | The text the filter reads; pass it when the visible label differs from `value`. |
| `isDisabled`       | `boolean` | no       | `false` | Dims the item and takes it out of the keyboard's reach.                         |
| `canCloseOnSelect` | `boolean` | no       | `true`  | Closes the palette once the item is picked.                                     |

## Emits

| Event    | Payload | Meaning                                                     |
| -------- | ------- | ----------------------------------------------------------- |
| `select` | `[]`    | Fires when the reader picks the item with Enter or a click. |

## Slots

| Slot      | Signature            | Meaning           |
| --------- | -------------------- | ----------------- |
| `default` | `default(): unknown` | The item content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- [CommandPaletteModal.dom.test.ts](../../../../tests/unit/presentation/overlays/CommandPaletteModal.dom.test.ts) — picking by key and by click, `canCloseOnSelect`, the disabled item.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

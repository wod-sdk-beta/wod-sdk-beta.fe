# CommandPaletteModalList

Renders the scrolling list of items the search field drives.

Source: [CommandPaletteModalList.vue](CommandPaletteModalList.vue).

Public import: `import { CommandPaletteModalList } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within `CommandPaletteModal`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                   |
| --------- | -------------------- | ------------------------- |
| `default` | `default(): unknown` | The groups and the items. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

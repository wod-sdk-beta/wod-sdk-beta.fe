# CommandPaletteModalContent

Renders the palette's panel, which its parts fill edge to edge.

Source: [CommandPaletteModalContent.vue](CommandPaletteModalContent.vue).

Public import: `import { CommandPaletteModalContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- A `ModalContent` without padding or gap; it takes no props, so its attributes and `class` are the only way in.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                           |
| --------- | -------------------- | ----------------------------------------------------------------- |
| `default` | `default(): unknown` | The `CommandPaletteModalInput` and the `CommandPaletteModalList`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

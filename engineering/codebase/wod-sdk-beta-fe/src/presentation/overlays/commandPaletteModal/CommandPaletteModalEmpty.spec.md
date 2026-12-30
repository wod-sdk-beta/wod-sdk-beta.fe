# CommandPaletteModalEmpty

Renders a notice, announced politely, while the search matches no item.

Source: [CommandPaletteModalEmpty.vue](CommandPaletteModalEmpty.vue).

Public import: `import { CommandPaletteModalEmpty } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within `CommandPaletteModal`; a compound part is not an independent root.
- A `role="status"`, rendered only while the search matches nothing, so its text is announced.
- Attributes and `class` reach the notice.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning     |
| --------- | -------------------- | ----------- |
| `default` | `default(): unknown` | The notice. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- [CommandPaletteModal.dom.test.ts](../../../../tests/unit/presentation/overlays/CommandPaletteModal.dom.test.ts) — the notice of a search without a match.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# CommandPaletteModalInput

Renders the palette's search field — a `role="combobox"` driving the option list.

Source: [CommandPaletteModalInput.vue](CommandPaletteModalInput.vue).

Public import: `import { CommandPaletteModalInput } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within the owner supplying `useCommandPaletteContext`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The field has no visible label, so it is named: the caller's `aria-label`, else the localized `CommandPaletteModalInput.label` (`'Search commands'`). The placeholder is a hint, not the name: the caller's `placeholder`, else the localized `CommandPaletteModalInput.placeholder` (`'Type a command…'`).

## Props

No declared props.

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [OverlayAudit.dom.test.ts](../../../../tests/unit/presentation/overlays/OverlayAudit.dom.test.ts) — the default name "Search commands" and a caller `aria-label` winning.
- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

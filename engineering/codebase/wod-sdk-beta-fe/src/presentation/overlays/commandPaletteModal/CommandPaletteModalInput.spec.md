# CommandPaletteModalInput

Renders the palette's search field, which filters the items and moves the highlight between them.

Source: [CommandPaletteModalInput.vue](CommandPaletteModalInput.vue).

Public import: `import { CommandPaletteModalInput } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within `CommandPaletteModal`; a compound part is not an independent root.
- Focus moves to the field when the palette opens. It is a `combobox` over the list; focus stays in it while
  `aria-activedescendant` names the highlighted item.
- ArrowUp and ArrowDown move the highlight around the ends; Home and End reach the first and the last item and leave the
  caret its own move; each scrolls the item into view. Enter picks it. Keys of an input method in progress are ignored,
  Safari's confirming key included (`KeyExtensions.isComposing`).
- Attributes and `class` reach the `<input>`; the wiring to the list (`id`, `role`, `aria-controls`) stays the palette's.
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
- [CommandPaletteModal.dom.test.ts](../../../../tests/unit/presentation/overlays/CommandPaletteModal.dom.test.ts) — naming the active item, the arrows, Home and End, Enter.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

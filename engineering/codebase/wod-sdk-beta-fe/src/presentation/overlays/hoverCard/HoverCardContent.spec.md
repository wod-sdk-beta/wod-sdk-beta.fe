# HoverCardContent

Renders the card against its trigger; it stays open while the pointer is over it.

Source: [HoverCardContent.vue](HoverCardContent.vue).

Public import: `import { HoverCardContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within the owner supplying `useHoverCardContext`; a compound part is not an independent root.
- `class` merges with the panel's own classes; every other attribute and listener lands on the panel.

## Behavior

- The portal and its positioner mount when the card opens and leave after the panel's exit animation.
- The card sits on `z-popover`, above a modal it opens in, and stays clickable there.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning           |
| --------- | -------------------- | ----------------- |
| `default` | `default(): unknown` | The card content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behaviour: [HoverPanels.dom.test.ts](../../../../tests/unit/presentation/overlays/HoverPanels.dom.test.ts) and [HoverPanels.browser.test.ts](../../../../tests/unit/presentation/overlays/HoverPanels.browser.test.ts).
- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

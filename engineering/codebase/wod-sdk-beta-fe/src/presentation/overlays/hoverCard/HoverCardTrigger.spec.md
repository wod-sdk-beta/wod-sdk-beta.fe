# HoverCardTrigger

Renders the element that opens the enclosing `HoverCard` on hover or focus, and anchors it.

Source: [HoverCardTrigger.vue](HoverCardTrigger.vue).

Public import: `import { HoverCardTrigger } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Mount within the owner supplying `useHoverCardContext`; a compound part is not an independent root.
- Attributes and listeners land on the rendered trigger; the caller's own handlers run first.

## Behavior

- A mouse or pen pointer and focus each hold the card: it opens after `openDelayMs` and closes `closeDelayMs` after both have left. The focus a mouse press leaves does not hold it, so the card goes with the pointer.
- A touch pointer does not open it, having no hover to end it; the focus a tap gives a focusable trigger does.
- Regression: `SheetsAndHoverCard.dom.test.ts` (delays) and `OverlayRoots.dom.test.ts` (touch, Escape, controlled open) in
  `tests/unit/presentation/overlays/`.

## Props

| Prop      | Type      | Required | Default | Meaning                                                                                                                               |
| --------- | --------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `asChild` | `boolean` | no       | `true`  | Merge onto the single slot child instead of rendering a `<span>`. Default `true`. Disable asChild to render the default span wrapper. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning              |
| --------- | -------------------- | -------------------- |
| `default` | `default(): unknown` | The trigger element. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# ResizableSeparator

Renders the draggable rule between two `<ResizablePanel>`s — arrow keys nudge, double-click resets.

Source: [ResizableSeparator.vue](ResizableSeparator.vue).

Public import: `import { ResizableSeparator } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Mount within `ResizablePanelsLayout`; a compound part is not an independent root.
- A mouse, a finger or a pen drags the split, one pointer at a time. `data-dragging` marks a drag.
- The arrows of its axis move the split by 1%, by 10% with Shift; a double click resets the pair.
- In right-to-left the drag and the arrows mirror: the left arrow grows the pane before the separator.
- A caller's `preventDefault()` on `pointerdown`, `keydown` or `dblclick` skips the separator's own handling.
- The rule is 4px. Under a coarse pointer an invisible hit area reaches 10px into each pane (`CoarseHitArea`).
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop         | Type      | Required | Default | Meaning                                                 |
| ------------ | --------- | -------- | ------- | ------------------------------------------------------- |
| `isDisabled` | `boolean` | no       | `false` | Whether the separator is inert: no drag, keys or reset. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

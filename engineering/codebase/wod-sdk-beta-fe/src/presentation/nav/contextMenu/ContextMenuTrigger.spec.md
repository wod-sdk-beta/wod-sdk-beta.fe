# ContextMenuTrigger

Renders the region a right-click, or a touch long-press, opens the menu over.

Source: [ContextMenuTrigger.vue](ContextMenuTrigger.vue).

Public import: `import { ContextMenuTrigger } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within `ContextMenu`; a compound part is not an independent root.
- A touch held for 600 ms opens the menu; a move past 8 px, a lift, disabling the region or unmount cancels it.
- Shift+F10 and the ContextMenu key open it at the region's start corner, and closing returns focus to the region.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop         | Type      | Required | Default     | Meaning                                                                   |
| ------------ | --------- | -------- | ----------- | ------------------------------------------------------------------------- |
| `asChild`    | `boolean` | no       | `false`     | The as-child toggle — renders the trigger as its single slot child.       |
| `isDisabled` | `boolean` | no       | `undefined` | The disabled state — blocks both the right-click and the long-press open. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning               |
| --------- | -------------------- | --------------------- |
| `default` | `default(): unknown` | The region's content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [InteractionSafety.dom.test.ts](../../../../tests/unit/presentation/nav/InteractionSafety.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Interaction guarantees

The region is keyboard focusable. ContextMenu and Shift-F10 open at its lower-left edge. Touch movement beyond the gesture tolerance, pointer cancellation, teardown and disabling cancel pending long-press. Pre-pointer focus is retained for restoration.

# MenubarTrigger

Renders one `role="menuitem"` button in the bar, and anchors its menu.

Source: [MenubarTrigger.vue](MenubarTrigger.vue).

Public import: `import { MenubarTrigger } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within a `MenubarMenu` of a `Menubar`; a compound part is not an independent root.
- A click toggles the menu; ArrowDown, Enter and Space open it. While another menu is open, the pointer switches to
  this one. A native or ARIA disabled trigger does neither and is skipped by the arrow keys.
- A finger only taps: its pointer does not switch menus, so a tap on another trigger opens that menu.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning            |
| --------- | -------------------- | ------------------ |
| `default` | `default(): unknown` | The trigger label. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [LiveValues.dom.test.ts](../../../../tests/unit/presentation/nav/LiveValues.dom.test.ts) · [InteractionSafety.dom.test.ts](../../../../tests/unit/presentation/nav/InteractionSafety.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

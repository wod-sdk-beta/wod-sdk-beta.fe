# NavigationMenuTrigger

Renders the button that expands an item's panel, and anchors the panel's position.

Source: [NavigationMenuTrigger.vue](NavigationMenuTrigger.vue).

Public import: `import { NavigationMenuTrigger } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within a `NavigationMenuItem`; a compound part is not an independent root.
- A click toggles the panel and ArrowDown opens it at its first control. While another panel is open, the pointer
  switches to this one, and the click that follows keeps it open.
- A finger only taps: its pointer does not switch panels, so a tap on another trigger opens that panel.
- `aria-expanded` tells the state, and `aria-controls` names the panel only while it is open. There is no
  `aria-haspopup`: the panel is a group of links, not a menu.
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
- Focused test references: [InteractionSafety.dom.test.ts](../../../../tests/unit/presentation/nav/InteractionSafety.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Interaction guarantees

ArrowDown opens the current panel and focuses its first interactive link after mount. Disabled triggers cannot open through hover or keyboard.

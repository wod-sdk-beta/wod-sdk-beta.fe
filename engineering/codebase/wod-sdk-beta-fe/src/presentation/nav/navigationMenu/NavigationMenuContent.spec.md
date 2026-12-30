# NavigationMenuContent

Renders the anchored panel for one item.

Source: [NavigationMenuContent.vue](NavigationMenuContent.vue).

Public import: `import { NavigationMenuContent } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within a `NavigationMenuItem`; a compound part is not an independent root.
- `class` and every other attribute land on the bordered panel.
- The panel mounts on open and unmounts after its exit animation; a closed panel keeps no positioner or dismiss layer,
  so the next Escape reaches the layer below. It paints at `z-popover`, the modal's tier, below a toast: of it and a
  dialog, the one opened later is on top.
- Escape and an outside press close it; Escape returns focus to the trigger when it was inside.
- Another item taking over, as by hover, returns focus to this panel's trigger when the panel held it.
- The panel is a `role="group"` named by its trigger, and every link inside it is its own tab stop.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning            |
| --------- | -------------------- | ------------------ |
| `default` | `default(): unknown` | The panel content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts) · [MenuLayers.browser.test.ts](../../../../tests/unit/presentation/nav/MenuLayers.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

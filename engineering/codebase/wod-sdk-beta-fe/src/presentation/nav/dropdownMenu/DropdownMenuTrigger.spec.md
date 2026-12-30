# DropdownMenuTrigger

Renders the button that toggles the enclosing `DropdownMenu` and anchors its menu.

Source: [DropdownMenuTrigger.vue](DropdownMenuTrigger.vue).

Public import: `import { DropdownMenuTrigger } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within `DropdownMenu`; a compound part is not an independent root.
- A click toggles the menu; Enter, Space and ArrowDown open it at the first row, ArrowUp at the last. A handler that
  prevents the event opts out.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `asChild` | `boolean` | no | `false` | Merges onto the single slot child (e.g. a `<Button>`) instead of rendering a `<button>`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The trigger content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

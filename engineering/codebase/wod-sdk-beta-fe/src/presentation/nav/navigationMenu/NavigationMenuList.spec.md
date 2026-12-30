# NavigationMenuList

Renders the horizontal strip of items, walked with the arrow keys.

Source: [NavigationMenuList.vue](NavigationMenuList.vue).

Public import: `import { NavigationMenuList } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The `NavigationMenuItem` entries. |

## Exposed handle

`{ el: HTMLElement | null }` is the list element. Read after mount; the handle is null before mount and after the child unmounts. It is suitable for native focus, measurement and scrolling; it does not expose child implementation methods.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

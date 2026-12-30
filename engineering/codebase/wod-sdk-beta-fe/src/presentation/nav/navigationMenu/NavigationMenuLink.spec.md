# NavigationMenuLink

Renders a plain link: in the strip it joins the roving tab stop, inside a panel it is a tab stop of its own.

Source: [NavigationMenuLink.vue](NavigationMenuLink.vue).

Public import: `import { NavigationMenuLink } from '@wod-sdk-beta/fe/presentation/nav';`.

## Contract

- Mount within the owner supplying `useRovingFocusItem`; a compound part is not an independent root.
- `href` passes the navigation check (http, https, mailto, tel or a relative path); any other
  scheme is dropped.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props. Anchor attributes such as `href`, `target` and `rel` reach the `<a>`.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning           |
| --------- | -------------------- | ----------------- |
| `default` | `default(): unknown` | The link content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [NavExamples.ts](../../../../apps/playground/src/gallery/fixtures/NavExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [MenuSurfaces.dom.test.ts](../../../../tests/unit/presentation/nav/MenuSurfaces.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

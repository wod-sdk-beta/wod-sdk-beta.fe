# AccordionGroupContent

Renders the collapsible panel body of an `AccordionGroupItem`, mounted while its trigger is open.

Source: [AccordionGroupContent.vue](AccordionGroupContent.vue).

Public import: `import { AccordionGroupContent } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useAccordionItemContext`; a compound part is not an independent root.
- The panel is a `CollapsibleGroupContent`: a `region` named by its header, which grows and fades as it opens and
  is inert and `aria-hidden` from the moment it closes. It unmounts after the close animation.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The panel body; its padding is the caller's, so it collapses to nothing. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

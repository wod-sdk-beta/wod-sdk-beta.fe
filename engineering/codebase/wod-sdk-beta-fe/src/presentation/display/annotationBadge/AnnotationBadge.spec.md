# AnnotationBadge

Renders a focusable annotation marker around content, or a bare numbered pin with `isPinOnly`.

Source: [AnnotationBadge.vue](AnnotationBadge.vue); the tone set and classes are in [AnnotationBadge.variants.ts](AnnotationBadge.variants.ts).

Public import: `import { AnnotationBadge } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Without a `default` slot, or with `isPinOnly`, only the pin draws; a slot that arrives or leaves after mount switches the form.
- The words name the marker and its number is hidden from assistive technology; a bare pin is named by its number.
- A resolved annotation takes the `resolved` tone and `line-through`; `data-tone` and `data-active` mark the root.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `index` | `number \| string` | no | — | The number shown in the pin; the `index` slot is the rich override. |
| `tone` | `Exclude<AnnotationTone, 'resolved'>` | no | `AnnotationTone.Comment` | The tone of the highlight and the pin; `isResolved` takes the `resolved` one. |
| `isPinOnly` | `boolean` | no | — | Draws the bare pin, without the underlined content. |
| `isResolved` | `boolean` | no | — | Dims the marker and strikes its content through. |
| `isActive` | `boolean` | no | — | Rings the annotation currently focused or hovered. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The annotated content; omit for a standalone pin. |
| `index` | `index?(): unknown` | The rich override of the pin's text, in place of the `index` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test: [SmallDisplayRoots.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRoots.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# CodeText

Renders inline or block code text in the mono face — styling only, no tokenizing.

Source: [CodeText.vue](CodeText.vue).

Public import: `import { CodeText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The code reads left to right in any page (`dir="ltr"`); a `dir` the caller passes wins.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `CodeTextVariant` | no | `CodeTextVariant.Inline` | The rendering mode: `inline` or `block`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The code text. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Right-to-left test: [SmallDisplayRightToLeft.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRightToLeft.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

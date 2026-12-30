# EyebrowText

Renders a tiny uppercase mini-heading above a section, at standard tracking.

Source: [EyebrowText.vue](EyebrowText.vue).

Public import: `import { EyebrowText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `level` | `HeadingLevel` | no | `3` | The outline level. |
| `tone` | `EyebrowTextTone` | no | `EyebrowTextTone.Muted` | The color tone: `muted` · `subtle` · `default`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The eyebrow's copy. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

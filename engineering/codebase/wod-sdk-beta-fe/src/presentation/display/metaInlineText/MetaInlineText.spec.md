# MetaInlineText

Renders an inline row of meta items with an optional trailing actions slot.

Source: [MetaInlineText.vue](MetaInlineText.vue).

Public import: `import { MetaInlineText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- An icon-led item with a fuller phrase for screen readers and a tone is a
  [`MetaInlineItem`](MetaInlineItem.spec.md) in the default slot; bare content works as before.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `gap` | `Gap` | no | `Gap.Step2` | The gap between the meta items, on the shared layout scale of `foundation/styles`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The meta items at the start. |
| `actions` | `actions?(): unknown` | The actions at the end, typically small buttons. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Right-to-left test: [SmallDisplayRightToLeft.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayRightToLeft.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# NotificationIndicator

Renders a tiny coloured unread dot; `BadgeOverlay` places it at a corner.

Source: [NotificationIndicator.vue](NotificationIndicator.vue).

Public import: `import { NotificationIndicator } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The dot is hidden from assistive technology; the control it marks says what is unread.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `tone` | `Tone` | no | `Tone.Danger` | The color tone. |
| `size` | `CompactSize` | no | `Size.Sm` | The size step. |
| `hasPulse` | `boolean` | no | `undefined` | Draws a pulsing ring around the dot. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Forced-colors test: [SmallDisplayForcedColors.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayForcedColors.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

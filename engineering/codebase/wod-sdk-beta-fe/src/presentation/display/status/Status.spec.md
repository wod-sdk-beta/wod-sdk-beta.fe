# Status

Renders a coloured dot beside a text label — server status, online presence, build state.

Source: [Status.vue](Status.vue).

Public import: `import { Status } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The dot and its pulse are the internal `StatusDot`, shared with `StatusIndicator`; forced colors paint it `CanvasText`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `tone` | `Severity` | no | `Severity.Success` | The semantic tone of the dot. |
| `hasPulse` | `boolean` | no | `undefined` | Draws a pulsing ring around the dot. |
| `size` | `CompactSize` | no | `Size.Md` | The visual size, driving the dot, type size and gap. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The label after the dot. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Forced-colors test: [SmallDisplayForcedColors.browser.test.ts](../../../../tests/unit/presentation/display/SmallDisplayForcedColors.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

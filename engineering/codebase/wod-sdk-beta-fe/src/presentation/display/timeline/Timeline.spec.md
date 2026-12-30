# Timeline

Renders a vertical rail of `TimelineItem` rows joined by connectors, none under the last.

Source: [Timeline.vue](Timeline.vue).

Public import: `import { Timeline } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The connector of a list's last row is hidden by CSS, so a `Timeline` nested in that row keeps its own lines.
- The root carries `role="list"`: a list styled without markers loses its native role in some engines.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `side` | `InlineSide` | no | `Align.Start` | The side the rail sits on, mirrored in right-to-left. |
| `isCompact` | `boolean` | no | `false` | Sets the rows closer together, for a dense activity feed (`data-compact`). |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The `TimelineItem` rows. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [TimelineAndTiles.dom.test.ts](../../../../tests/unit/presentation/display/TimelineAndTiles.dom.test.ts) and, for the connectors, [ConversationAndCards.browser.test.ts](../../../../tests/unit/presentation/display/ConversationAndCards.browser.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

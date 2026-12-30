# MessageGroup

Renders a scrolling message viewport with sticky auto-scroll and a jump-to-latest affordance.

Source: [MessageGroup.vue](MessageGroup.vue).

Public import: `import { MessageGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Unmount disposes the subscriptions, listeners or timers registered by this implementation.
- While `canStickToBottom` and the reader is at the bottom, the viewport follows any growth of its content — a new message, a
  streamed answer, a loaded image — and any change of its own height, such as a footer appearing. It watches sizes
  (`ResizeObserver`), so growth inside a bubble that re-renders alone counts.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- A reader who asked for reduced motion jumps without a smooth scroll, whatever `behavior` a caller passes.
- The jump button leaves once the reader is at the bottom; focus it held moves to the message log.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `canStickToBottom` | `boolean` | no | `true` | Keeps the newest content in view while the reader is at the bottom. |
| `bottomThreshold` | `number` | no | `32` | The distance in pixels from the end that still counts as the bottom. |
| `showJumpToBottom` | `boolean` | no | `true` | Shows a jump-to-latest button while the reader is scrolled away. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `header` | `header?(): unknown` | The region above the message stream, such as "load older". |
| `default` | `default(): unknown` | The message rows. |
| `footer` | `footer?(): unknown` | The region below the message stream, such as a typing indicator. |

## Exposed handle

`{ el, scrollToBottom, isAtBottom: isNearBottom }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [ConversationAndCards.browser.test.ts](../../../../tests/unit/presentation/display/ConversationAndCards.browser.test.ts) (sticky scroll, jump to latest) and [Conversation.dom.test.ts](../../../../tests/unit/presentation/display/Conversation.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

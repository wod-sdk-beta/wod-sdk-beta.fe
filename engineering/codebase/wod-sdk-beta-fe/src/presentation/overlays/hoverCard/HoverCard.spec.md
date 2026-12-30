# HoverCard

Renders its slot and owns the open state and the hover timing of the card in it.

Source: [HoverCard.vue](HoverCard.vue).

Public import: `import { HoverCard } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- `open` with `update:open` is the controlled state; `defaultOpen` seeds the uncontrolled one. External prop updates do not emit.
- The root renders no element; attributes go to `HoverCardTrigger` and `HoverCardContent`.
- Unmount cancels the pending delays.

## Behavior

- The pointer on the trigger, focus on it and the pointer on the card each hold the card open. It closes `closeDelayMs` after the last of them lets go, so a pointer passing over a focused trigger does not close it.
- Only the trigger opens the card: the pointer on the card keeps an open one up and never reopens a closed one.
- While something holds it open, the card is a passthrough dismissable layer, and no longer one during `closeDelayMs`: Escape reaches the top open layer only, so inside a modal the first press closes the card and the next one the modal. An outside press passes through to the layer below.
- Escape forgets every hold, so the card returns only on a new pointer enter or focus.

## Props

| Prop           | Type        | Required | Default            | Meaning                                                        |
| -------------- | ----------- | -------- | ------------------ | -------------------------------------------------------------- |
| `open`         | `boolean`   | no       | `undefined`        | The open state, controlled. The `v-model:open` binding target. |
| `defaultOpen`  | `boolean`   | no       | `false`            | The initial open state when uncontrolled. Default `false`.     |
| `openDelayMs`  | `number`    | no       | `700`              | The hover dwell before opening, in ms. Default 700.            |
| `closeDelayMs` | `number`    | no       | `300`              | The grace period before closing, in ms. Default 300.           |
| `placement`    | `Placement` | no       | `Placement.Bottom` | Where the card sits against its trigger.                       |
| `offset`       | `number`    | no       | `8`                | The distance between anchor and card in px. Default 8.         |

## Emits

| Event         | Signature                         | Meaning                                                        |
| ------------- | --------------------------------- | -------------------------------------------------------------- |
| `update:open` | `'update:open': [open: boolean];` | Fires when the card opens or closes — the `v-model:open` half. |

## Slots

| Slot      | Signature            | Meaning                                    |
| --------- | -------------------- | ------------------------------------------ |
| `default` | `default(): unknown` | `HoverCardTrigger` and `HoverCardContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Behaviour: [HoverPanels.dom.test.ts](../../../../tests/unit/presentation/overlays/HoverPanels.dom.test.ts), [SheetsAndHoverCard.dom.test.ts](../../../../tests/unit/presentation/overlays/SheetsAndHoverCard.dom.test.ts) and, in a real browser, [HoverPanels.browser.test.ts](../../../../tests/unit/presentation/overlays/HoverPanels.browser.test.ts).
- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

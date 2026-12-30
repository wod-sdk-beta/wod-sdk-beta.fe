# Modal

Renders its slot and owns the open state of the dialog in it.

Source: [Modal.vue](Modal.vue).

Public import: `import { Modal } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- `canDismissOnOutsideClick` and `canDismissOnEscape` gate the two dismissals of the reader; a `ModalClose` and a drag of the sheet close it whatever they say.
- Renders no element of its own: attributes on it are dropped.

## Props

| Prop                       | Type        | Required | Default  | Meaning                                           |
| -------------------------- | ----------- | -------- | -------- | ------------------------------------------------- |
| `open`                     | `boolean`   | no       | —        | The open state, controlled.                       |
| `defaultOpen`              | `boolean`   | no       | `false`  | The initial open state when uncontrolled.         |
| `canDismissOnOutsideClick` | `boolean`   | no       | `true`   | Closes on a click outside the panel.              |
| `canDismissOnEscape`       | `boolean`   | no       | `true`   | Closes on Escape.                                 |
| `role`                     | `ModalRole` | no       | `dialog` | The ARIA role of the panel; `AlertModal` sets it. |

## Emits

| Event         | Payload           | Meaning                                                    |
| ------------- | ----------------- | ---------------------------------------------------------- |
| `update:open` | `[open: boolean]` | Fires when the dialog opens or closes, for `v-model:open`. |

## Slots

| Slot      | Signature            | Meaning                                    |
| --------- | -------------------- | ------------------------------------------ |
| `default` | `default(): unknown` | The `ModalTrigger` and the `ModalContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# AlertModal

Renders a `Modal` that asks for a decision: an `alertdialog` a click outside does not dismiss.

Source: [AlertModal.vue](AlertModal.vue).

Public import: `import { AlertModal } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- The open state follows `useOpenState`: `open` / `update:open` when controlled, else seeded once by `defaultOpen`. A controlled root only requests a change.
- A `Modal` with `role="alertdialog"` that a click outside never dismisses; the reader answers with `AlertModalAction` or `AlertModalCancel`, or leaves with Escape while `canDismissOnEscape` is on.
- Renders no element of its own: attributes on it are dropped.

## Props

| Prop                 | Type      | Required | Default | Meaning                                   |
| -------------------- | --------- | -------- | ------- | ----------------------------------------- |
| `open`               | `boolean` | no       | —       | The open state, controlled.               |
| `defaultOpen`        | `boolean` | no       | `false` | The initial open state when uncontrolled. |
| `canDismissOnEscape` | `boolean` | no       | `true`  | Closes on Escape.                         |

## Emits

| Event         | Payload           | Meaning                                                    |
| ------------- | ----------------- | ---------------------------------------------------------- |
| `update:open` | `[open: boolean]` | Fires when the dialog opens or closes, for `v-model:open`. |

## Slots

| Slot      | Signature            | Meaning                                         |
| --------- | -------------------- | ----------------------------------------------- |
| `default` | `default(): unknown` | The `ModalTrigger` and the `AlertModalContent`. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# OverlayLayer

Renders the panel that traps focus, closes on Escape and hands focus back to the trigger.

Source: [OverlayLayer.vue](OverlayLayer.vue).

Internal implementation: `ModalContent` and `DrawerContent` compose it.

## Contract

- The element is the dialog's panel, so a dialog without a control takes focus on it and its name is spoken.
- A modal `FocusScope` over it: focus is trapped, Tab loops, and the rest of the page is inert while it is
  mounted. On unmount focus returns to `context.triggerEl`.
- Escape closes through `context.setOpen(false)` while `context.dismissOnEscape` is on.
- It reports a press outside the panel through `onOutsidePress` and closes nothing: the page behind is inert, so the
  caller's full-window element takes the click (`useOverlayPanel().outside`). A press that an overlay above it took, such
  as one that closed a menu, is not reported.
- Attributes and `class` reach the element.

## Props

| Prop               | Type                           | Required | Default | Meaning                                                                                |
| ------------------ | ------------------------------ | -------- | ------- | -------------------------------------------------------------------------------------- |
| `context`          | `OverlayRoot`                  | yes      | —       | The state of the overlay's root.                                                       |
| `onMountAutoFocus` | `(event: CustomEvent) => void` | no       | —       | Runs before focus enters the panel; `preventDefault()` leaves the move to the handler. |
| `onOutsidePress` | `(event: PointerEvent) => void` | no | — | Runs on a press outside the panel that no overlay above it took. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                 |
| --------- | -------------------- | ------------------------------------------------------- |
| `default` | `default(): unknown` | The panel content. |

## Exposed handle

`{ el }`. The panel element, or `null` before mount and after the exit.

## Verification

- Exercised through its callers: [OverlayPanel.dom.test.ts](../../../tests/unit/presentation/overlays/OverlayPanel.dom.test.ts), [Overlays.contract.dom.test.ts](../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts).

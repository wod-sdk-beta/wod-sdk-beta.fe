# OverlayFrame

Renders a modal panel in a portal over its backdrop, with the page's scroll locked while it is open.

Source: [OverlayFrame.vue](OverlayFrame.vue).

Internal implementation: `ModalContent` and `DrawerContent` compose it.

## Contract

- Order in the portal: the scroll lock around the backdrop, then the slot, so the panel paints over the backdrop.
- Closing unlocks the scroll at once; the backdrop fades out on its own `Presence`.
- One stacking context at `z-modal` around both: a dialog opened later paints over all of an earlier one and dims it.
  Popovers and menus share the tier, so the same order holds between a dialog and a panel.
- Mount it only while the overlay is open or leaving (`v-if="isOpen || layer"`): the portal then joins the page when the
  dialog opens, so the one opened last is on top wherever it is declared.

## Props

| Prop            | Type      | Required | Default | Meaning                                                        |
| --------------- | --------- | -------- | ------- | -------------------------------------------------------------- |
| `isOpen`        | `boolean` | yes      | —       | The open state, which the scroll lock and the backdrop follow. |
| `showBackdrop`  | `boolean` | yes      | —       | Draws the backdrop behind the panel.                           |
| `isBlurred`     | `boolean` | no       | `false` | Blurs what is behind the backdrop.                             |
| `backdropClass` | `string`  | no       | —       | The extra classes of the backdrop.                             |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                           |
| --------- | -------------------- | --------------------------------- |
| `default` | `default(): unknown` | The element that holds the panel. |

## Exposed handle

No explicit exposed handle.

## Verification

- Exercised through its callers: [OverlayPanel.dom.test.ts](../../../tests/unit/presentation/overlays/OverlayPanel.dom.test.ts), [Overlays.contract.dom.test.ts](../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts).

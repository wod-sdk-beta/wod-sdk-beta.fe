# DismissableLayer

Sources: [DismissableLayer.vue](DismissableLayer.vue), [UseDismissableLayer.ts](UseDismissableLayer.ts),
[LayerStack.ts](LayerStack.ts). Exported from `foundation/primitives`.

Every open panel of a document is one layer on its stack. The component is a `div` that is a layer while it is mounted;
`useDismissableLayer` gives the same to a component that already has its panel element, or that stays mounted while the
panel opens and closes. Neither changes the open state: the callbacks own the close decision. Background isolation and
focus belong to `FocusScope`; being a layer does not make a panel modal.

## The stack

- The last layer opened is on top. A layer never sits above one opened from it, whichever of the two mounts first.
- Only opening moves a layer: an `isEnabled` or `node` getter that re-runs with the same answer leaves it where it is.
- "Opened from" follows the Vue tree, so it survives Teleport.
- A layer inside a `Presence` leaves the stack the moment the `Presence`, or any one around it, starts its exit: a panel
  that is still on screen but closing uses up neither the next Escape nor the next press.
- Each owner document has its own stack, with one listener pair that goes away with its last layer.

## Escape

Goes to the top layer only, once. A layer that ignores it (`canDismissOnEscape: false`) still stops it. Escape during
IME composition (`KeyExtensions.isComposing`, Safari's confirming key included), and one that something inside already
handled (`defaultPrevented`), dismisses nothing.

## An outside press

A `pointerdown` walks down from the top layer:

- outside the layer, it calls `onOutsidePointerDown`; inside, it does not;
- then it stops, unless the layer has `isPassthrough`: a tooltip or a hover card must not use up the press that should
  close the popover under it.

Inside a layer means its own element, any layer opened from it, and any `Portal` rendered in either. A press in a
persistent portal (a toast) is outside of nothing. A layer with `canDismissOnOutsideClick: false` still stops the press.

## useDismissableLayer

| Option                 | Type                                    | Default | Meaning                                                       |
| ---------------------- | --------------------------------------- | ------- | ------------------------------------------------------------- |
| `node`                 | `MaybeRefOrGetter<HTMLElement \| null>` | —       | The panel; the layer opens once it is mounted. Omit for none. |
| `isEnabled`            | `MaybeRefOrGetter<boolean>`             | `true`  | The open state, when the owner outlives its panel.            |
| `isPassthrough`        | `boolean`                               | `false` | Let an outside press reach the layer below too.               |
| `onEscape`             | `(event: KeyboardEvent) => void`        | —       | Escape, while this is the top layer.                          |
| `onOutsidePointerDown` | `(event: PointerEvent) => void`         | —       | A press outside this layer and everything opened from it.     |

`useEscape(handler, isEnabled)` (`foundation/shortcuts`) is a passthrough layer with no element: its handler runs only
while it is the top layer, and an outside press goes through it. Use `useDismissableLayer` with `node` for a panel that
an outside press closes. Outside a component (an `effectScope`) a layer joins the stack with no parent.

Verification: `tests/unit/foundation/primitives/DismissableLayer.dom.test.ts` (every rule above),
`DismissableLayer.browser.test.ts` (the real key and pointer over a dialog), `Ownership.dom.test.ts` (IME).

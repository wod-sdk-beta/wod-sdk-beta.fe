# OverlayTrigger

Renders the control that opens, or toggles, the enclosing overlay and anchors its panel. It is the one body behind `ModalTrigger`, `DrawerTrigger` and `PopoverTrigger`, which stay the public names and pass their own context.

Source: [OverlayTrigger.vue](OverlayTrigger.vue). Internal: not exported from the overlays barrel.

## Contract

- The control is a `button type="button"` with `aria-haspopup="dialog"`, `aria-expanded` and `data-state` following the open state; `asChild` merges the same onto the single slot child.
- A click opens the overlay, or flips it when `canToggle` is set; a caller's `onClick` runs first, and `event.preventDefault()` cancels the change.
- After mount it writes its element to `context.triggerEl`, the anchor and focus-return target of the panel.
- Automatic attribute inheritance is disabled; the source forwards fallthrough attributes to the control.

## Props

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `context` | `OverlayContext` | yes | none | The root's `open`, `setOpen` and `triggerEl`. |
| `canToggle` | `boolean` | no | `false` | Flip the open state on click instead of only opening. |
| `asChild` | `boolean` | no | `false` | Merge onto the single slot child instead of rendering a `<button>`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
| --- | --- | --- |
| `default` | `default(): unknown` | The trigger content. |

## Exposed handle

`el`: the control's DOM element, or `null` before mount.

## Verification

`tests/unit/presentation/overlays/OverlayRoots.dom.test.ts` (aria, open, toggle, `asChild`, `defaultPrevented`, `el`).

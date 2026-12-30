# OverlayTrigger

Renders the control that opens or toggles the enclosing overlay.

Source: [OverlayTrigger.vue](OverlayTrigger.vue). Internal: not exported from the overlays barrel.

## Contract

- The control is a `button type="button"` with `aria-haspopup="dialog"`, `aria-expanded` and `data-state` following the open state; `asChild` merges the same onto the single slot child.
- A click opens the overlay, or flips it when `canToggle` is set; a caller's `onClick` runs first, and `event.preventDefault()` cancels the change.
- `useOverlayTrigger` writes its element to `context.triggerEl`, the anchor and focus-return target of the panel, and
  follows it when an `asChild` child is replaced.
- Automatic attribute inheritance is disabled; the source forwards fallthrough attributes to the control.

## Props

| Prop        | Type             | Required | Default | Meaning                                                              |
| ----------- | ---------------- | -------- | ------- | -------------------------------------------------------------------- |
| `context`   | `OverlayContext` | yes      | —       | The open state and the trigger element of the enclosing overlay.     |
| `canToggle` | `boolean`        | no       | `false` | Toggles the overlay on click instead of only opening it.             |
| `asChild`   | `boolean`        | no       | `false` | Merges onto the single slot child instead of rendering a `<button>`. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning              |
| --------- | -------------------- | -------------------- |
| `default` | `default(): unknown` | The trigger content. |

## Exposed handle

`el`: the control's DOM element, or `null` before mount.

## Verification

`tests/unit/presentation/overlays/OverlayRoots.dom.test.ts` (aria, open, toggle, `asChild`, `defaultPrevented`, `el`).

# Portal

Source: [Portal.vue](Portal.vue). Exported from `foundation/primitives`.

Renders its slot into `document.body`, or into `container`, inside one wrapper `div`. It renders nothing on the server
and teleports after mount: `document.body` does not exist during a server render, and a Teleport with a missing target
warns and drops its content.

## Ownership

The content moves in the DOM but stays part of the place it was written in:

- **Focus scope** — the wrapper joins the enclosing `FocusScope` as a branch of its own. A modal therefore keeps the
  tooltips, hover cards, option lists and menus opened from it clickable and focusable, with or without a focus scope
  inside them. A second modal opened on top still makes them inert.
- **Dismissable layer** — a press on the content counts as inside the enclosing layer, and inside every layer around
  that one, so picking from a portalled list does not close the popover that holds the field.

A portal rendered outside every scope and layer belongs to none, and a modal makes it inert like the rest of the page.

## `isPersistent`

For a notice that must work over whatever is open: a toast stack, an undo bar. Such a portal:

- is never made inert by a modal, and neither is any ancestor of it, so its live regions keep speaking;
- may take and keep focus while a modal traps it. The modal still takes the initial focus when it opens, and focus
  returns to a control in the notice when that control opened the modal;
- dismisses nothing: a press on it is not an outside press for any layer.

The wrapper carries `data-portal-persistent`. Give the content a `z-index` above `z-modal` (`z-toast`), or the modal
paints over it.

## Props

| Prop           | Type                  | Default         | Meaning                                                  |
| -------------- | --------------------- | --------------- | -------------------------------------------------------- |
| `container`    | `HTMLElement \| null` | `document.body` | The container to render into.                            |
| `name`         | `string`              | —               | The optional named layer, set as `data-portal-name`.     |
| `isPersistent` | `boolean`             | `false`         | Keep the content usable while a modal is open, as above. |

Verification: `tests/unit/foundation/primitives/PortalModal.browser.test.ts` (real pointer and focus),
`Portal.dom.test.ts` and `FocusScopeRegistry.dom.test.ts` (the inert branches), `DismissableLayer.dom.test.ts` (presses).

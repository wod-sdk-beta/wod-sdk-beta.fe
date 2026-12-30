# ModalContent

Renders the modal dialog's panel over its backdrop.

Source: [ModalContent.vue](ModalContent.vue).

Public import: `import { ModalContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- `size` picks the max-width step (`OverlaySize`, exported by the overlays group): `sm` 24rem · `md` 32rem · `lg` 42rem ·
  `xl` 56rem · `full` the window inside its gutter. The panel is centered and reaches
  that cap whatever its content length: `w-full` resolves against the window, never against the content.
- The panel caps at the viewport (`100dvh - 2rem`) as a flex column: its `ModalBody` scrolls between a fixed header and footer, and a panel without a body scrolls whole.
- `height` (`ModalHeight`, exported beside the component) is `auto` by default: the panel fits its content under that
  cap. `fixed` holds the card at the height paired with `size` — `sm` 24rem · `md` 32rem · `lg` 40rem · `xl` 48rem ·
  `full` the window, each capped at the window — so content that streams in or changes step scrolls the body and
  never moves the frame. The panel carries `data-height`.
- `phoneLayout` (`ModalPhoneLayout`, exported beside the component) applies below `sm`; from `sm` up every layout is the
  centred card.
  - `fullscreen` (default) fills the window with no corner radius. `ModalBody` takes the free height and scrolls, so the
    footer pins to the bottom; a `<form>` that is the panel's direct child joins that column. Without a body the
    panel scrolls whole.
  - `sheet` docks to the bottom edge at full width, rounded on top, under the same `100dvh - 2rem` cap.
  - `card` keeps the centred card inside the 1rem gutter.
- The phone layout's width, height and radius win over a caller's `class`, which still shapes the card.
- `fullscreen` reserves the top and bottom safe-area insets, `sheet` the bottom one; the spacers are `aria-hidden` and
  collapse from `sm` up. `fullscreen` also offsets `ModalClose` below the top inset.
- Phones rise from the bottom edge (`--animate-sheet-in` / `--animate-sheet-out`); the card pops. Every animation is
  `motion-safe:`, so reduced motion shows and hides the panel without movement.
- `canDragToDismiss` lets a phone `sheet` be dragged down by a grab handle, and draws the handle only then (the shared
  `OverlayHandle`, `data-sheet-handle`, the panel's first child). A release more than `min(96px, a third of the panel)`
  below its rest closes the dialog whatever the owner's outside-click dismissal says; a shorter one springs back, a
  cancelled pointer returns the panel to rest, and so does an owner that refuses the close. The handle is `aria-hidden` and pointer-only (one rest, so no tab stop):
  Escape and the dialog's own controls stay the keyboard path. Below `sm` the handle strip (28px) is the panel's top
  room: its top padding is `0`, so a caller adds no `pt-7` for it. Ignored by the other phone layouts and from `sm` up.
- A click anywhere outside the card closes the dialog while `canDismissOnOutsideClick` is on, beside the card as well as
  above it. A press that began inside the card and ends outside it, as in a text selection, does not, and neither does
  one that closed an overlay above the dialog, such as a menu: one press closes one thing.
- A dialog opened over another one paints above it and dims it, wherever the two are declared.
- A closing dialog takes no press, so a double click on its action runs it once.
- A modal FocusScope traps and loops focus and makes the page behind inert; closing returns focus to the trigger. A
  dialog without a control takes focus on the panel itself.
- `ModalTitle` names the dialog and `ModalDescription` describes it, by their own `id` when they carry one. An
  `aria-label`, `aria-labelledby` or `aria-describedby` on the panel wins.
- Mount within the owner supplying `useModalContext`; a compound part is not an independent root.
- Attributes and `class` reach the panel.

## Props

| Prop               | Type               | Required | Default      | Meaning                                                                               |
| ------------------ | ------------------ | -------- | ------------ | ------------------------------------------------------------------------------------- |
| `showBackdrop`     | `boolean`          | no       | `true`       | Shows the backdrop behind the panel.                                                  |
| `isBlurred`        | `boolean`          | no       | `false`      | Blurs what is behind the backdrop.                                                    |
| `size`             | `OverlaySize`      | no       | `md`         | The max-width step; a `max-w-*` class still overrides it.                             |
| `height`           | `ModalHeight`      | no       | `auto`       | Fits the content or holds the height paired with `size`.                              |
| `variant`          | `SurfaceVariant`   | no       | `elevated`   | The visual recipe.                                                                    |
| `tone`             | `Tone`             | no       | —            | The color tone the recipe is tinted with.                                             |
| `radius`           | `SurfaceRadius`    | no       | `lg`         | The corner rounding.                                                                  |
| `padding`          | `SurfacePadding`   | no       | `xl`         | The inner spacing step.                                                               |
| `elevation`        | `SurfaceElevation` | no       | —            | The shadow depth.                                                                     |
| `phoneLayout`      | `ModalPhoneLayout` | no       | `fullscreen` | The layout below the `sm` breakpoint; from there up it is the centred card.           |
| `canDragToDismiss` | `boolean`          | no       | `false`      | Draws a grab handle on a phone `sheet` and closes the dialog when it is dragged down. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning                                                 |
| --------- | -------------------- | ------------------------------------------------------- |
| `default` | `default(): unknown` | The panel content: the header, the body and the footer. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts),
  [ModalWidth.browser.test.ts](../../../../tests/unit/presentation/overlays/ModalWidth.browser.test.ts),
  [ModalHeight.dom.test.ts](../../../../tests/unit/presentation/overlays/ModalHeight.dom.test.ts),
  [ModalHeight.browser.test.ts](../../../../tests/unit/presentation/overlays/ModalHeight.browser.test.ts),
  [ModalPhoneLayout.dom.test.ts](../../../../tests/unit/presentation/overlays/ModalPhoneLayout.dom.test.ts),
  [ModalPhone.browser.test.ts](../../../../tests/unit/presentation/overlays/ModalPhone.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- The whole exit: [OverlayExit.browser.test.ts](../../../../tests/unit/presentation/overlays/OverlayExit.browser.test.ts).
- Stacked with menus, popovers and other dialogs: [OverlayStack.browser.test.ts](../../../../tests/unit/presentation/overlays/OverlayStack.browser.test.ts).
- Outside click and naming: [OverlayPanel.dom.test.ts](../../../../tests/unit/presentation/overlays/OverlayPanel.dom.test.ts), [ModalDismissal.browser.test.ts](../../../../tests/unit/presentation/overlays/ModalDismissal.browser.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

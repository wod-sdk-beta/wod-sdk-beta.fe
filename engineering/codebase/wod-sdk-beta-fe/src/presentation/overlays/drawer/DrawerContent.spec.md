# DrawerContent

Renders the drawer's panel over its backdrop, against one edge of the window.

Source: [DrawerContent.vue](DrawerContent.vue).

Public import: `import { DrawerContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- `size` caps the width of a side drawer and the height of a top or bottom one.
- A modal FocusScope traps and loops focus and makes the page behind inert; closing returns focus to the trigger.
- `DrawerTitle` names the dialog and `DrawerDescription` describes it, by their own `id` when they carry one. An
  `aria-label`, `aria-labelledby` or `aria-describedby` on the panel wins.
- Mount within the owner supplying `useDrawerContext`; a compound part is not an independent root.
- Attributes and `class` reach the panel, which carries the drawer's `side` in `data-side` (`start`, never `left`).

## Behavior

- A click outside the panel closes the drawer while `canDismissOnOutsideClick` is on. The modal FocusScope makes the
  scrim inert, so the clicks land on a transparent full-window layer that holds the panel; closed, the layer lets
  every pointer through. A press that began inside the panel does not close it, nor does one that closed an overlay
  above it, such as a popover. Regression: `tests/unit/presentation/overlays/SheetDismissal.browser.test.ts`.

### Sheet mode (`side="bottom"`)

- `snapPoints` (`DrawerSnap[]`, lowest first, exported beside the component) makes the drawer a sheet: it takes the
  height of its rest instead of `size`, draws a grab handle (`OverlayHandle`) as the panel's first child, and drags
  between its rests. Ignored on the other sides, with a development warning; so is `size` while `snapPoints` is set.
- `DrawerSnap` is a named step, never a raw length: `peek` 25dvh · `half` 50dvh · `tall` 75dvh · `full` 100dvh − 3rem ·
  `content` (the content's own height, capped at `full`). A product that needs another height asks for a step.
- The rest is `v-model:snap` (the step, not an index). Uncontrolled, it starts at `defaultSnap` (default the first of
  `snapPoints`) and returns to it each time the drawer opens. A `snap` outside `snapPoints` reads as the first of them.
  The panel carries `data-snap` with the current step.
- With 2+ rests the handle is a focusable `separator` that holds the initial focus, speaks its height ("Height 1 of
  3") and steps with ArrowUp and ArrowDown; ArrowDown at the lowest rest closes while the sheet can be dragged closed.
  With one rest it is drawn for the pointer only (`aria-hidden`, not focusable): Escape and the close button close.
- A drag on the handle changes the height between rests and translates the panel down below the lowest. A release more
  than `min(96px, lowest rest / 3)` below the lowest rest closes the drawer (`canDragToDismiss`); anything else settles
  at the nearest rest, a `pointercancel` returns to the rest the drag started from, and an owner that refuses
  the close gets the panel back at rest. The exit slides from where the
  finger let go. The height and slide transitions run behind `motion-safe:`.
- `canDragToDismiss` defaults to `true` with `snapPoints`, else `false`. Set alone on a bottom drawer it adds a
  close-only handle (`aria-hidden`) and the drawer keeps its `size`; the drag closes it whatever
  `canDismissOnOutsideClick` says.

## Props

| Prop               | Type                        | Required | Default                   | Meaning                                                                                      |
| ------------------ | --------------------------- | -------- | ------------------------- | -------------------------------------------------------------------------------------------- |
| `showBackdrop`     | `boolean`                   | no       | `true`                    | Shows the backdrop behind the panel.                                                         |
| `isBlurred`        | `boolean`                   | no       | `false`                   | Blurs what is behind the backdrop.                                                           |
| `size`             | `OverlaySize`               | no       | `md`                      | The width of a side drawer, or the height of a top or bottom one.                            |
| `variant`          | `SurfaceVariant`            | no       | `elevated`                | The visual recipe.                                                                           |
| `tone`             | `Tone`                      | no       | —                         | The color tone the recipe is tinted with.                                                    |
| `radius`           | `SurfaceRadius`             | no       | `none`                    | The corner rounding.                                                                         |
| `padding`          | `SurfacePadding`            | no       | `xl`                      | The inner spacing step.                                                                      |
| `elevation`        | `SurfaceElevation`          | no       | `3`                       | The shadow depth.                                                                            |
| `snapPoints`       | `ReadonlyArray<DrawerSnap>` | no       | —                         | The heights a bottom drawer rests at, lowest first; set, it is a sheet dragged between them. |
| `snap`             | `DrawerSnap`                | no       | —                         | The rest the sheet sits at, controlled. The `v-model:snap` binding target.                   |
| `defaultSnap`      | `DrawerSnap`                | no       | the first of `snapPoints` | The rest an uncontrolled sheet opens at.                                                     |
| `canDragToDismiss` | `boolean`                   | no       | `true` with `snapPoints`  | Closes a bottom drawer dragged down by its handle, which it draws.                           |

## Emits

| Event         | Payload              | Meaning                                                       |
| ------------- | -------------------- | ------------------------------------------------------------- |
| `update:snap` | `[snap: DrawerSnap]` | Fires when a sheet moves to another rest, for `v-model:snap`. |

## Slots

| Slot      | Signature            | Meaning                                                 |
| --------- | -------------------- | ------------------------------------------------------- |
| `default` | `default(): unknown` | The panel content: the header, the body and the footer. |

## Exposed handle

`{ el }`. The panel element, or `null` while the drawer is closed.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts), [DrawerSheet.dom.test.ts](../../../../tests/unit/presentation/overlays/DrawerSheet.dom.test.ts) (sheet state and keys), [SheetDismissal.browser.test.ts](../../../../tests/unit/presentation/overlays/SheetDismissal.browser.test.ts) (outside tap, touch drag, cancel, nearest rest, content rest). Consult the named test assertions for the behavior actually covered.
- The whole exit: [OverlayExit.browser.test.ts](../../../../tests/unit/presentation/overlays/OverlayExit.browser.test.ts).
- Outside click and naming: [OverlayPanel.dom.test.ts](../../../../tests/unit/presentation/overlays/OverlayPanel.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

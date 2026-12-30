# PopoverContent

Renders the popover's panel against its trigger.

Source: [PopoverContent.vue](PopoverContent.vue).

Public import: `import { PopoverContent } from '@wod-sdk-beta/fe/presentation/overlays';`.

## Contract

- Opening moves focus to the first control of the panel. `:can-auto-focus="false"` leaves focus where it is, for a panel
  that only shows information; a modal popover ignores it.
- Focus trap, loop and background modality follow the root's `isModal`.
- The panel stays mounted until its exit has played, and takes no pointer meanwhile. One that reopens during its exit
  takes focus on the panel itself.
- A press on the trigger never counts as an outside press: the trigger toggles the popover itself.
- A panel whose trigger leaves the page while it is open stays where it stood.
- The panel lies on `z-popover`, the modal's tier: a dialog opened from it or over it covers it, and a popover opened
  inside a dialog paints over that dialog.
- `isBare` draws no surface, width or padding; the caller's content draws them.
- Escape dismissal restores the trigger; outside-pointer dismissal preserves the selected outside target.
- Mount within the owner supplying `usePopoverContext`; a compound part is not an independent root.
- Attributes and `class` reach the panel.

## Props

| Prop           | Type               | Required | Default  | Meaning                                                                |
| -------------- | ------------------ | -------- | -------- | ---------------------------------------------------------------------- |
| `isBare`       | `boolean`          | no       | `false`  | Draws no surface: no fill, border, shadow, padding or width.           |
| `variant`      | `SurfaceVariant`   | no       | `raised` | The visual recipe.                                                     |
| `tone`         | `Tone`             | no       | —        | The color tone the recipe is tinted with.                              |
| `radius`       | `SurfaceRadius`    | no       | —        | The corner rounding.                                                   |
| `padding`      | `SurfacePadding`   | no       | `lg`     | The inner spacing step.                                                |
| `elevation`    | `SurfaceElevation` | no       | —        | The shadow depth.                                                      |
| `canAutoFocus` | `boolean`          | no       | `true`   | Moves focus into the panel when it opens; a modal popover always does. |

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning            |
| --------- | -------------------- | ------------------ |
| `default` | `default(): unknown` | The panel content. |

## Exposed handle

`{ el }`. The panel element, or `null` while the popover is closed.

## Verification

- Public render fixture: [OverlaysExamples.ts](../../../../apps/playground/src/gallery/fixtures/OverlaysExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [KeyboardExit.browser.test.ts](../../../../tests/unit/presentation/forms/KeyboardExit.browser.test.ts), [Overlays.contract.dom.test.ts](../../../../tests/unit/presentation/overlays/Overlays.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- The whole exit, for this panel, the modal's and the drawer's: [OverlayExit.browser.test.ts](../../../../tests/unit/presentation/overlays/OverlayExit.browser.test.ts).
- Initial focus, reopening, the bare panel and class merging: [PopoverContent.dom.test.ts](../../../../tests/unit/presentation/overlays/PopoverContent.dom.test.ts).
- The paint order with a dialog, by pixel: [OverlayStack.browser.test.ts](../../../../tests/unit/presentation/overlays/OverlayStack.browser.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

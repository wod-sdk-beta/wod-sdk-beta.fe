# OverlayHandle

Renders the grab handle at the top of a bottom sheet.

Source: [OverlayHandle.vue](OverlayHandle.vue). Internal: not exported from the overlays barrel; `ModalContent` renders it today.

## Contract

- The root is a `div[data-sheet-handle]`, 28px tall (`h-7`), the panel's first child, with a centred grip that turns to `CanvasText` under forced colours. It carries `touch-action: none` (`touch-none`), which a touch drag needs.
- `isAdjustable` false (default): the handle is `aria-hidden="true"` with no role and no tab stop. A panel with one rest closes with Escape or its close button, so a tab stop that only repeats Escape is noise.
- `isAdjustable` true: a focusable `role="separator"`, `aria-orientation="horizontal"`, `aria-valuenow` = `index`, `aria-valuemin` 0, `aria-valuemax` = `count - 1`, `aria-valuetext` "Height {index + 1} of {count}" (`OverlayHandle.snapPosition`) and `aria-label` "Resize sheet" (`OverlayHandle.resize`), with a visible focus ring. The host binds `@keydown` to `useSheetDrag`'s `onKeydown`.
- `useSheetDrag` owns the drag and the keys:
  - between two rests the panel's height follows the pointer, up to the highest rest; below the lowest the panel moves
    down as a whole;
  - a release more than `min(96px, a third of the lowest rest)` below the lowest rest closes, where the host allows it;
    any other release settles at the nearest rest;
  - a cancelled pointer, a reopening and an owner that refuses the close all put the panel back at rest;
  - ArrowUp and ArrowDown step one rest; ArrowDown at the lowest closes, where the host allows it.
- Listeners and classes fall through to the root.

## Props

| Prop           | Type      | Required | Default | Meaning                                                                                       |
| -------------- | --------- | -------- | ------- | --------------------------------------------------------------------------------------------- |
| `isAdjustable` | `boolean` | no       | `false` | Steps between rests: a focusable separator that speaks its height; else for the pointer only. |
| `index`        | `number`  | no       | `0`     | The rest the panel sits at, from 0.                                                           |
| `count`        | `number`  | no       | `1`     | The number of rests the panel has.                                                            |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`el`: the root element, or `null` before mount; the host passes it to `useSheetDrag` as the drag handle.

## Verification

`tests/unit/presentation/overlays/OverlayHandle.dom.test.ts` (both modes, fall-through, `el`), `UseSheetDrag.dom.test.ts` (the drag), `ModalPhone.browser.test.ts` (the 28px strip and the drag in a real layout).

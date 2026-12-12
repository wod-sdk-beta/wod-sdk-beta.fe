# OverlayHandle

Renders the grab handle at the top of a bottom-docked panel: the strip a finger drags and, when the panel has several rests, the separator a keyboard steps. `useSheetDrag` binds the drag to it and the host panel binds the keys.

Source: [OverlayHandle.vue](OverlayHandle.vue). Internal: not exported from the overlays barrel; `ModalContent` renders it today.

## Contract

- The root is a `div[data-sheet-handle]`, 28px tall (`h-7`), the panel's first child, with a centred grip that turns to `CanvasText` under forced colours. It carries `touch-action: none` (`touch-none`), which a touch drag needs.
- `isAdjustable` false (default): the handle is `aria-hidden="true"` with no role and no tab stop. A panel with one rest closes with Escape or its close button, so a tab stop that only repeats Escape is noise.
- `isAdjustable` true: a focusable `role="separator"`, `aria-orientation="horizontal"`, `aria-valuenow` = `index`, `aria-valuemin` 0, `aria-valuemax` = `count - 1`, `aria-valuetext` "Height {index + 1} of {count}" (`Sheet.snapPosition`) and `aria-label` "Resize sheet" (`Sheet.resize`), with a visible focus ring. The host binds `@keydown` to `useSheetDrag`'s `onKeydown`.
- Listeners and classes fall through to the root.

## Props

| Prop | Type | Required | Default | Meaning |
| --- | --- | --- | --- | --- |
| `isAdjustable` | `boolean` | no | `false` | Steps between rests: a focusable separator that speaks its height; otherwise pointer-only and hidden from assistive tech. |
| `index` | `number` | no | `0` | The rest the panel sits at, from 0. |
| `count` | `number` | no | `1` | How many rests the panel has. |

## Emits

None declared.

## Slots

None.

## Exposed handle

`el`: the root element, or `null` before mount; the host passes it to `useSheetDrag` as the drag handle.

## Verification

`tests/unit/presentation/overlays/OverlayHandle.dom.test.ts` (both modes, fall-through, `el`), `UseSheetDrag.dom.test.ts` (the drag), `ModalPhone.browser.test.ts` (the 28px strip and the drag in a real layout).

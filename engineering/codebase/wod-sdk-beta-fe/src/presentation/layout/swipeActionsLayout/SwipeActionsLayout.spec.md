# SwipeActionsLayout

Renders a row that drags sideways to reveal its action slots.

Source: [SwipeActionsLayout.vue](SwipeActionsLayout.vue).

Public import: `import { SwipeActionsLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Behavior

- Dragging past `threshold` snaps a side open; a side narrower than the threshold opens when it is dragged all the
  way. A tap on the content closes it.
- The sides are logical: in a right-to-left row `start` sits on the right and the drag that opens it runs leftward.
- One primary pointer drags at a time. The pointer is captured only after 6px of travel, so a link or a button inside
  the row keeps its click, and a drag that starts on one ends without it.
- The actions stay in the tab order after the content. Focusing one slides its side open so the focused button is
  on screen; Escape or focus leaving the row closes it.
- Tests: `SwipeActionsLayout.dom.test.ts` and `LayoutGestures.browser.test.ts` in `tests/unit/presentation/layout`, and
  the focus rules in `tests/unit/presentation/display/TextAvatarsSlides.dom.test.ts`.

## Props

| Prop          | Type      | Required | Default | Meaning                                                           |
| ------------- | --------- | -------- | ------- | ----------------------------------------------------------------- |
| `threshold`   | `number`  | no       | `60`    | The drag distance in px past which the row snaps open.            |
| `actionWidth` | `number`  | no       | `72`    | The width of one action in px, which sets how far a side opens.   |
| `isDisabled`  | `boolean` | no       | `false` | Whether the drag is off; a focused action still slides into view. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                                                               |
| --------- | --------------------- | ------------------------------------------------------------------------------------- |
| `default` | `default(): unknown;` | The row body.                                                                         |
| `start`   | `start?(): unknown;`  | The actions at the start side, revealed by dragging toward the end. One element each. |
| `end`     | `end?(): unknown;`    | The actions at the end side, revealed by dragging toward the start. One element each. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

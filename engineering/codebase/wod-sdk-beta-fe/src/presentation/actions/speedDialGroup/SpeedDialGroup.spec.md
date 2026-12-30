# SpeedDialGroup

Renders a pinned trigger that fans a stack of action buttons out across the viewport when opened.

Source: [SpeedDialGroup.vue](SpeedDialGroup.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- `position` is named by the writing direction (`bottom-end`, `bottom-start`, `bottom-center`, `top-end`, `top-start`, `top-center`), through the shared `FloatingCornerClass` map. `direction` is `up`, `down`, `start` or `end`: `start` and `end` fan the items toward the inline start or end of the trigger and centre them on the trigger's cross axis alike; `left` and `right` are gone.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- An open dial is one layer of the dismissable stack: Escape closes it and leaves the modal or panel around it open;
  a press beside it closes it, and the layers below judge that press too.
- The arrow keys follow the fan: the one pointing away from the trigger moves to the next action, its opposite to the
  previous, wrapping at both ends. That is up and down for a vertical fan, and left and right for a horizontal one,
  mirrored on a right-to-left page. A horizontal menu says so with `aria-orientation`.
- The menu takes its name from the trigger (`aria-labelledby`), whose `id` is generated unless the caller sets one.
- Actions follow every render of the parent, an action whose slot or attributes change while the dial is open included.

## Props

| Prop          | Type                      | Required | Default                       | Meaning                                                                             |
| ------------- | ------------------------- | -------- | ----------------------------- | ----------------------------------------------------------------------------------- |
| `position`    | `FloatingCorner`          | no       | `FloatingCorner.BottomEnd`    | The viewport anchor, named by the writing direction. Default `bottom-end`.          |
| `direction`   | `SpeedDialGroupDirection` | no       | `undefined`                   | The axis the action items fan out along. Defaults to the one implied by `position`. |
| `open`        | `boolean`                 | no       | `undefined`                   | The controlled open state.                                                          |
| `defaultOpen` | `boolean`                 | no       | `false`                       | The uncontrolled initial state.                                                     |
| `gap`         | `Gap`                     | no       | `Gap.Step3`                   | The space between stacked action items, a step of the spacing scale (0.75rem).      |

## Emits

| Event         | Signature                         | Meaning                                                           |
| ------------- | --------------------------------- | ----------------------------------------------------------------- |
| `update:open` | `'update:open': [open: boolean];` | Fires when the dial opens or closes, carrying the new open state. |

## Slots

| Slot      | Signature              | Meaning                                                                                       |
| --------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown;` | The `SpeedDialGroupTrigger` and the `SpeedDialGroupAction` items, in the order they fan out. |

## Exposed handle

`{ el: rootEl }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Position and direction test: [FloatingPositions.dom.test.ts](../../../../tests/unit/presentation/actions/FloatingPositions.dom.test.ts).
- Escape, outside press, arrow keys, menu name and content props: [SpeedDialInteraction.dom.test.ts](../../../../tests/unit/presentation/actions/SpeedDialInteraction.dom.test.ts).
- Public render fixture: [ActionsExamples.ts](../../../../apps/playground/src/gallery/fixtures/ActionsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

Arrow navigation skips native/ARIA-disabled items, and ignores composing or caller-cancelled keys. Closing restores the trigger only while the dial owns focus, including controlled close. No delayed focus callback can steal focus from a newly opened surface. Actions remaining during exit animation cannot run. Trigger anchoring uses the FAB's exposed DOM handle.

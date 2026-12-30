# useChoiceItem

Wires one choice item (checkbox, radio, switch or choice card) to its ids, its group, its name and its ARIA.

Source: [UseChoiceItem.ts](UseChoiceItem.ts). Internal: not exported from the package.

## Contract

- `useChoiceItem(props, { group?, omit })` returns live getters: `inputId`, `labelId`, `descriptionId`,
  `hasDescription`, `isReadOnly`, `inputAttrs`, `el` and `onChange`. Read them off the object; do not destructure.
- The calling template names its inner input `ref="inner"`, binds `inputAttrs` to it and calls `onChange` on `change`.
- It reads the `label` and `description` props and slots of the calling component, a slot that arrives later included.
- `inputAttrs` carries the item's own props (less its texts and `omit`), the caller's attributes, the id, the ARIA and, when set, the
  `value`; without a `value` a checkbox or radio keeps the native `on`.
- With a description the control is named by the label text alone and described by the description; a caller's
  `aria-label` or `aria-labelledby` keeps the name.
- Inside a `Field` and no group, an item with an `id` of its own and no description is still named by its label text,
  in place of the field's label, which the inner input's `ownIdLabel` would give.
- Inside a group the item takes the group's selection, `name` and `form` (its own without one) and its required and
  invalid flags, and leaves the field's ids to the group. Its own `isDisabled` and `isReadOnly` add to the group's and
  cannot undo them; outside a group they win over the field's.
- `onChange` reports nothing while the event is cancelled or the item is disabled or read-only.

## Verification

- [ChoiceSubmission.dom.test.ts](../../../tests/unit/presentation/forms/ChoiceSubmission.dom.test.ts), [ChoiceLocks.dom.test.ts](../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts),
  [ChoiceNames.dom.test.ts](../../../tests/unit/presentation/forms/ChoiceNames.dom.test.ts).

# ChoiceGroupLayout

Renders a choice group's fieldset: the legend, the items in a row or column, and the anchor of the form's reset.

Source: [ChoiceGroupLayout.vue](ChoiceGroupLayout.vue). Internal: not exported from the package.

## Contract

- The fieldset takes its id, disabled state, name, description, invalid state and passthrough attributes from the
  group's `control` ([useFieldControl](UseFieldControl.spec.md)). It carries `data-readonly` while read-only, and
  `aria-readonly` only with `role="radiogroup"`, the one role here that allows it.
- It hands its own locks to every control inside it, so a text field beside the items is locked with them.
- It registers the form reset above its items, so the items leave the reset to the group, and emits `form-reset`.

## Props

| Prop          | Type               | Required | Meaning                                   |
| ------------- | ------------------ | -------- | ----------------------------------------- |
| `control`     | `FieldControl`     | yes      | The group's field control.                |
| `label`       | `string \| number` | no       | The legend; the `label` slot replaces it. |
| `orientation` | `Orientation`      | yes      | The direction the items run in.           |
| `role`        | `'radiogroup'`     | no       | Set by a group of radios.                 |

## Emits

`form-reset`: the group's form was reset.

## Slots

`default` (the items), `label`.

## Exposed handle

`{ el }`: the `<fieldset>`.

## Verification

- Exercised through `CheckboxGroup` and `RadioGroup`: [ChoiceLocks.dom.test.ts](../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts),
  [CompositeReset.dom.test.ts](../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts).

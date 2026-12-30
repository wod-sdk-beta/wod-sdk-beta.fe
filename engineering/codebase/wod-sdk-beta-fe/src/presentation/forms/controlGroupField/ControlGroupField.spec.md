# ControlGroupField

Renders a muted label with the controls it names, as one row of a settings list or stacked.

Source: [ControlGroupField.vue](ControlGroupField.vue) · look: [ControlGroupField.variants.ts](ControlGroupField.variants.ts).

Public import: `import { ControlGroupField } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The root is a `group` named by the label. A caller's `role`, `aria-label` or `aria-labelledby` wins; one left `undefined` does not.
- It draws the label only: a control that needs an id, messages or a state from its label sits in a `Field`.
- `class` merges into the root and every other attribute reaches it.

## Props

| Prop          | Type               | Required | Default      | Meaning                                                                       |
| ------------- | ------------------ | -------- | ------------ | ----------------------------------------------------------------------------- |
| `label`       | `string \| number` | yes      | —            | The group's label, which names the group.                                     |
| `orientation` | `Orientation`      | no       | `horizontal` | Whether the label sits beside the controls or above them.                     |
| `hasDivider`  | `boolean`          | no       | `true`       | Whether a hairline parts the group from the next one.                         |
| `labelWidth`  | `SizeValue`        | no       | —            | The fixed label width beside the controls, such as `6rem`, which aligns rows. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                            |
| --------- | --------------------- | -------------------------------------------------- |
| `label`   | `label?(): unknown;`  | The label's content, in place of the `label` prop. |
| `default` | `default(): unknown;` | The controls the label names.                      |

## Exposed handle

`{ el }` — the root element.

## Verification

- [FieldChrome.dom.test.ts](../../../../tests/unit/presentation/forms/FieldChrome.dom.test.ts).
- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts), for render and SSR compatibility.

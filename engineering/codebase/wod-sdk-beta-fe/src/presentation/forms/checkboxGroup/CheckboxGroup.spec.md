# CheckboxGroup

Renders a question with several answers at once: a fieldset of `CheckboxField` items, keyed by each item's `value`.

Source: [CheckboxGroup.vue](CheckboxGroup.vue).

Public import: `import { CheckboxGroup } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The fieldset is a [ChoiceGroupLayout](../ChoiceGroupLayout.spec.md). A surrounding `Field` hands it the id, label, description and invalid state; disabled and read-only cascade to every item, which cannot undo them, and to any other control beside the items.
- With a `name`, the form receives it once per ticked box, under each box's `value`; without one each box keeps its own name. `form` ties the boxes to a form elsewhere on the page.
- A read-only group keeps and submits its selection and refuses changes; it carries `data-readonly`.

## Props

| Prop           | Type                    | Required | Default      | Meaning                                                              |
| -------------- | ----------------------- | -------- | ------------ | -------------------------------------------------------------------- |
| `label`        | `string \| number`      | no       | —            | The group's legend. Fill the `label` slot for richer content.        |
| `name`         | `string`                | no       | —            | The name every ticked box submits under.                             |
| `modelValue`   | `ReadonlyArray<string>` | no       | —            | The selected values, controlled. The `v-model` binding target.       |
| `defaultValue` | `ReadonlyArray<string>` | no       | —            | The initial values (uncontrolled).                                   |
| `isDisabled`   | `boolean`               | no       | `undefined`  | The disabled state of every item; falls back to the field.           |
| `isReadOnly`   | `boolean`               | no       | `undefined`  | Keeps the selection and refuses changes; falls back to the field.    |
| `orientation`  | `Orientation`           | no       | `'vertical'` | The layout direction. Default `vertical`.                            |
| `id`           | `string`                | no       | —            | The group's id. Auto-filled from `FormControl` context when omitted. |

## Emits

| Event               | Signature                                              | Meaning                                                              |
| ------------------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: ReadonlyArray<string>];` | Fires when the reader ticks or unticks an item — the `v-model` half. |

## Slots

| Slot      | Signature             | Meaning                                           |
| --------- | --------------------- | ------------------------------------------------- |
| `default` | `default(): unknown;` | The `CheckboxField` items, each with its `value`. |
| `label`   | `label?(): unknown;`  | The legend, richer than the `label` prop.         |

## Exposed handle

`{ el }`: the `<fieldset>`; `null` before mount.

## Verification

- Reset regressions: [CompositeReset.dom.test.ts](../../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts).

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Submitted values and locks: [ChoiceSubmission.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceSubmission.dom.test.ts), [ChoiceLocks.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceLocks.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# RadioGroup

Renders a question whose answers all stay visible, one of them picked: `RadioField` items for short answers, `ChoiceCard` items for answers that need an icon or a description. Use [ChoicePicker](../choicePicker/ChoicePicker.spec.md) where the list belongs behind a button.

Source: [RadioGroup.vue](RadioGroup.vue).

Public import: `import { RadioGroup } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Behavior

- Every item shares the group `name` (generated when omitted), so the browser moves the arrow keys between the radios, mirrored right to left.
- The fieldset is a [ChoiceGroupLayout](../ChoiceGroupLayout.spec.md) with `role="radiogroup"`. Inside a `Field`, the group
  takes the id, label, description and invalid state; disabled, read-only and required cascade to every item, and the locks to any
  other control beside them. An item cannot undo the group's lock; a required radio name asks for one pick in the group.
- `form` ties the radios to a form elsewhere on the page.
- A read-only group keeps and submits its selection, refuses picks and carries `aria-readonly`.
- While controlled, a pick only requests the change: after the owner answers, every radio is put back on the model,
  so a declined pick leaves the checked dot where it was.
- Regression: `tests/unit/presentation/forms/RadioGroup.dom.test.ts`, `FieldWrappers.dom.test.ts`,
  `ChoiceSubmission.dom.test.ts`, `ChoiceLocks.dom.test.ts`; in a bottom drawer, `ChoiceInputs.browser.test.ts`.

## Props

| Prop           | Type               | Required | Default      | Meaning                                                                            |
| -------------- | ------------------ | -------- | ------------ | ---------------------------------------------------------------------------------- |
| `label`        | `string \| number` | no       | —            | The group's legend. Fill the `label` slot for richer content.                      |
| `name`         | `string`           | no       | —            | The shared `name` (required for native radio behavior). Auto-generated if omitted. |
| `modelValue`   | `string \| null`   | no       | —            | The selected value, controlled. The `v-model` binding target.                      |
| `defaultValue` | `string \| null`   | no       | —            | The initial value (uncontrolled).                                                  |
| `isDisabled`   | `boolean`          | no       | `undefined`  | The disabled state of every item; falls back to the field.                         |
| `isReadOnly`   | `boolean`          | no       | `undefined`  | Keeps the selection and refuses changes; falls back to the field.                  |
| `isRequired`   | `boolean`          | no       | `undefined`  | Whether the form asks for a pick; falls back to the field.                         |
| `orientation`  | `Orientation`      | no       | `'vertical'` | The layout direction. Default `vertical`.                                          |
| `id`           | `string`           | no       | —            | The group's id. Auto-filled from `FormControl` context when omitted.               |

## Emits

| Event               | Signature                                       | Meaning                                                              |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string \| null];` | Fires when the reader picks a different option — the `v-model` half. |

## Slots

| Slot      | Signature             | Meaning                                                        |
| --------- | --------------------- | -------------------------------------------------------------- |
| `default` | `default(): unknown;` | The `RadioField` or `ChoiceCard` items, each with its `value`. |
| `label`   | `label?(): unknown;`  | The legend, richer than the `label` prop.                      |

## Exposed handle

`{ el }`: the `<fieldset>`; `null` before mount.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

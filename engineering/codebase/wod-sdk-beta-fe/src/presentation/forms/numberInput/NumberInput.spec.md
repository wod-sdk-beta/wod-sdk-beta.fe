# NumberInput

Renders a numeric input flanked by minus and plus buttons that step the value by `step`.

Source: [NumberInput.vue](NumberInput.vue).

Public import: `import { NumberInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The value is a finite number, or null while the field is empty. Each number the browser can read is reported as it is typed; text it cannot read yet, such as `-`, `5e` or, in Chrome, `12.`, reports nothing.
- Nothing is written into the field while the reader types. What the owner made of the number, a clamp, a rounding, a default or a refusal, shows once the reader leaves the field or presses Enter, and at once for a stepper button.
- Text left as no number stays on screen, draws the invalid surface and sets `aria-invalid`, and the value stays the last number the field read, such as 5 under `5e`. The next number, an emptied field, a new value from the owner and a reset clear the mark ([useDraftValue](../UseDraftValue.spec.md)). Stepping from it starts from 0, as the browser does.
- A field that shows such text holds its form back: a native form by the browser's own check, and a bound `Field` with "Enter a valid number" as the field's error. A plain form with `novalidate` sends the held number.
- The field keeps the reader's own spelling, such as `1.0` or `2.50`, while it reads as the value; a value set from outside shows in its own. `-0` commits as `0`.
- Stepper buttons honor disabled and readonly, and fire no `input` or `change` at a bound; input mode is decimal.
- Inside a `Field` the control takes its id, disabled, read-only, required and invalid states; a set prop wins, and the caller's `aria-describedby` joins the field's description.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop             | Type             | Required | Default       | Meaning                                                                                                         |
| ---------------- | ---------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------- |
| `size`           | `InputSize`      | no       | —             | The control size.                                                                                               |
| `border`         | `InputBorder`    | no       | —             | The border weight.                                                                                              |
| `ring`           | `InputRing`      | no       | —             | The focus-ring weight.                                                                                          |
| `inputClass`     | `string`         | no       | —             | Classes for the `<input>` itself; `class` lands on the wrapper.                                                 |
| `step`           | `number`         | no       | `1`           | The increment granularity of the stepper buttons and arrow keys. Default 1.                                     |
| `incrementLabel` | `string`         | no       | `'Increment'` | Accessible text for the increment action.                                                                       |
| `decrementLabel` | `string`         | no       | `'Decrement'` | Accessible text for the decrement action.                                                                       |
| `modelValue`     | `number \| null` | no       | —             | The value, controlled. The `v-model` binding target. Emits a finite number, or null once the field is empty.    |
| `defaultValue`   | `number \| null` | no       | —             | The initial value when uncontrolled.                                                                            |
| `id`             | `string`         | no       | —             | The control's id. Auto-filled from `Field` context when omitted.                                                |
| `isDisabled`     | `boolean`        | no       | `undefined`   | The disabled state. Falls back to the surrounding field's `isDisabled`.                                         |
| `isRequired`     | `boolean`        | no       | `undefined`   | The required state. Falls back to the surrounding field's `isRequired`.                                         |
| `isReadOnly`     | `boolean`        | no       | `undefined`   | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.                         |
| `isInvalid`      | `boolean`        | no       | `undefined`   | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`.           |

## Emits

| Event               | Signature                                       | Meaning                                                                                                        |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: number \| null];` | Fires when the reader types or steps the number, and with null as the field is emptied — the `v-model` half.   |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Unreadable text: [UnreadableInput.browser.test.ts](../../../../tests/unit/presentation/forms/UnreadableInput.browser.test.ts), also for `CurrencyInput` and `PercentInput`.
- Focused test references: [EditingBehavior.dom.test.ts](../../../../tests/unit/presentation/forms/EditingBehavior.dom.test.ts), [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.

## Behavior

- The stepper buttons are not tab stops (`tabindex="-1"`; the arrow keys step the native input) and reach 44 x 44px on a coarse pointer through a pseudo-element hit area, with a wider gap between them and the input's right padding widened to match.

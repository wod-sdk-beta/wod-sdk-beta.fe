# PinInput

Renders a row of single-character PIN cells with auto-advance, paste-spread, autofill-spread and backspace-to-previous.

Source: [PinInput.vue](PinInput.vue).

Public import: `import { PinInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- A cell holds one character, so a longer value in a cell is a one-time code an autofill inserted: it spreads over the cells from the first like a paste (characters the `type` rejects are dropped, extra ones cut at `length`) and `update:modelValue` / `complete` fire. With `isDisabled` or `isReadOnly` the cell goes back to the model's character.
- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the outer state owner. Nested controls reconcile without issuing their own default requests. Composite drafts remount from the resolved state. A cancelled reset changes nothing.

- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The wrapper is a `group` named by the caller's `aria-label` or the field's label, since each cell is named by its place. The first cell takes the id and the description; `class` and every other attribute land on the wrapper.
- ArrowLeft and ArrowRight move to the cell on that side, so they mirror in a right-to-left page.
- The value is the characters in a row. A cell emptied in the middle stays empty on screen, and the value closes the gap; a value set from outside fills the cells from the first.
- An edit that leaves the value as it is emits nothing.
- With a `name`, a hidden input submits the full string.
- Under a coarse pointer the `sm` cell takes the `md` size, a 44px square (`pointer-coarse:size-11`); the other sizes already reach it.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                      | Kind           |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | -------------- |
| field box, sizes `sm` and `md` | 32px / 40px → at least 44px tall, text centred                                                    | visible height |
| field text, every size         | 14px / 12px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into a focused field | text size      |
| cell, size `sm`                | 36px → 44px square                                                                                | visible size   |

## Props

| Prop           | Type           | Required | Default     | Meaning                                                                                                                                          |
| -------------- | -------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `length`       | `number`       | no       | `6`         | The number of digit cells. Default 6.                                                                                                            |
| `modelValue`   | `string`       | no       | —           | The value, controlled (full string). The `v-model` binding target.                                                                               |
| `defaultValue` | `string`       | no       | —           | The uncontrolled initial value.                                                                                                                  |
| `type`         | `PinInputType` | no       | `'numeric'` | The allowed characters — digits (`numeric`) or any letter or digit (`alphanumeric`). Default `numeric`.                                          |
| `size`         | `ControlSize`  | no       | `'md'`      | The cell size: `sm`, `md` or `lg`.                                                                                                               |
| `isMasked`     | `boolean`      | no       | `undefined` | The masked mode — renders each cell as `*` (good for verification codes).                                                                        |
| `id`           | `string`       | no       | Field id    | The first cell's id.                                                                                                                             |
| `name`         | `string`       | no       | —           | The hidden input name; the hidden input submits the full string.                                                                                 |
| `isDisabled`   | `boolean`      | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                                                          |
| `isReadOnly`   | `boolean`      | no       | `undefined` | Keeps the value but blocks changes: every cell is `readonly` and an input is refused. A set prop wins over the surrounding field's `isReadOnly`. |
| `isRequired`   | `boolean`      | no       | `undefined` | Marks the first cell `aria-required`. A set prop wins over the surrounding field's `isRequired`.                                                 |
| `isInvalid`    | `boolean`      | no       | `undefined` | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`.                                            |

## Emits

| Event               | Signature                               | Meaning                                                                          |
| ------------------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string];` | Fires when the reader types, pastes or deletes a character — the `v-model` half. |
| `complete`          | `complete: [value: string];`            | Fires when the reader fills the final cell, carrying the complete code.          |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Reset regressions: [CompositeReset.dom.test.ts](../../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts).

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Autofill, `isReadOnly` and `isRequired`: [PinInputAutofill.dom.test.ts](../../../../tests/unit/presentation/forms/PinInputAutofill.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

## Behavior

- A cell that receives a character the `type` does not allow is emptied again, so the screen shows what the model holds.

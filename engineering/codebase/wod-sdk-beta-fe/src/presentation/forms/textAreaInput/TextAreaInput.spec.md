# TextAreaInput

Renders a fixed-height multi-line textarea on the shared input visual base, sized by `rows`.

Source: [TextAreaInput.vue](TextAreaInput.vue).

Public import: `import { TextAreaInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Inside a `Field` the control takes its id, disabled, read-only, required and invalid states; a set prop wins, and the caller's `aria-describedby` joins the field's description.
- Takes the shared input floor under a coarse pointer (at least 44px high, `pointer-coarse:min-h-11`); its row height already exceeds it.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element | Touch change                                                                                    | Kind      |
| ------- | ----------------------------------------------------------------------------------------------- | --------- |
| text    | 14px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into the focused textarea | text size |

## Props

| Prop           | Type          | Required | Default     | Meaning                                                                                                                                                  |
| -------------- | ------------- | -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`         | `InputSize`   | no       | —           | The control size.                                                                                                                                        |
| `border`       | `InputBorder` | no       | —           | The border weight.                                                                                                                                       |
| `ring`         | `InputRing`   | no       | —           | The focus-ring weight.                                                                                                                                   |
| `rows`         | `number`      | no       | `3`         | The visible row count. Default 3.                                                                                                                        |
| `modelValue`   | `string`      | no       | —           | The value, controlled. The `v-model` binding target.                                                                                                     |
| `defaultValue` | `string`      | no       | —           | The initial value when uncontrolled.                                                                                                                     |
| `id`           | `string`      | no       | —           | The control's id. Auto-filled from `Field` context when omitted.                                                                                         |
| `isDisabled`   | `boolean`     | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                                                                  |
| `isRequired`   | `boolean`     | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.                                                                                  |
| `isReadOnly`   | `boolean`     | no       | `undefined` | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.                                                                  |
| `isInvalid`    | `boolean`     | no       | `undefined` | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`.                                                    |
| `isSkeleton`   | `boolean`     | no       | `undefined` | Keeps rows, radius and border width as the placeholder, masks value and placeholder text, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                               | Meaning                                                    |
| ------------------- | --------------------------------------- | ---------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string];` | Fires when the reader edits the text — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.

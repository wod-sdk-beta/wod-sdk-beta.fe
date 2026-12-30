# SearchInput

Renders a search field with a leading magnifier and an optional clear button inside the border.

Source: [SearchInput.vue](SearchInput.vue).

Public import: `import { SearchInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Inside a `Field` the control takes its id, disabled, read-only, required and invalid states; a set prop wins, and the caller's `aria-describedby` joins the field's description.
- A read-only field shows no clear button, a disabled one a disabled button; neither clears nor emits `clear`.
- Under a coarse pointer the field is at least 44px high, and the 32px clear button takes the tap across an invisible
  44 x 44px area centred on it (`CoarseHitArea`), so the button and its icon keep their place; the text keeps its start
  and stops short of that area (`pointer-coarse:pe-11`). A fine pointer keeps the 40px field. The `xs` step stays
  dense.
- The `pill` shape rounds the field and its clear button alike (`rounded-full`); the default keeps the control's own
  corner on both (`rounded` on the button).

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                      | Kind           |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | -------------- |
| field box, sizes `sm` and `md` | 32px / 40px → at least 44px tall, text centred                                                    | visible height |
| field text, every size         | 14px / 12px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into a focused field | text size      |
| text end                       | stops 44px short of the clear button (`pointer-coarse:pe-11`); the box and the text start stay    | padding        |

## Props

| Prop           | Type               | Required | Default     | Meaning                                                                                               |
| -------------- | ------------------ | -------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `size`         | `InputSize`        | no       | —           | The control size.                                                                                     |
| `shape`        | `SearchInputShape` | no       | `'default'` | The silhouette: `default` · `pill` (the field's ends and its clear button fully rounded).             |
| `border`       | `InputBorder`      | no       | —           | The border weight.                                                                                    |
| `ring`         | `InputRing`        | no       | —           | The focus-ring weight.                                                                                |
| `isClearable`  | `boolean`          | no       | `true`      | Shows a clear (×) button while an editable field holds text. Default `true`.                          |
| `modelValue`   | `string`           | no       | —           | The value, controlled. The `v-model` binding target.                                                  |
| `defaultValue` | `string`           | no       | —           | The initial value when uncontrolled.                                                                  |
| `id`           | `string`           | no       | —           | The control's id. Auto-filled from `Field` context when omitted.                                      |
| `isDisabled`   | `boolean`          | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                               |
| `isRequired`   | `boolean`          | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.                               |
| `isReadOnly`   | `boolean`          | no       | `undefined` | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.               |
| `isInvalid`    | `boolean`          | no       | `undefined` | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. |

## Emits

| Event               | Signature                               | Meaning                                                                                  |
| ------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string];` | Fires when the reader edits the query — the `v-model` half.                              |
| `clear`             | `clear: [];`                            | Fires when the reader empties the field with the clear button, after the value is reset. |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- [SearchInputShape.dom.test.ts](../../../../tests/unit/presentation/forms/SearchInputShape.dom.test.ts) reads the pill
  class on the field and on the clear button; [SearchInputShape.browser.test.ts](../../../../tests/unit/presentation/forms/SearchInputShape.browser.test.ts)
  measures both radii in a real browser: the pill's clear button is a full circle, the default's stays at the control's corner.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.

# TextInput

Renders a single-line text input; email, tel, url, number, password and search have dedicated components.

Source: [TextInput.vue](TextInput.vue).

Public import: `import { TextInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is text: `modelValue` and `defaultValue` are `string` and `update:modelValue` carries the typed text unchanged. Bind a number to `NumberInput`, or convert at the boundary. `tests/types/AuditLowsApi.ts` fails to compile on a number `modelValue`.
- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- The caller's `aria-describedby` joins the field's description; every other attribute the caller sets wins over the field.
- Under a coarse pointer (a finger) the field is at least 44px high at the `sm` and `md` sizes (`pointer-coarse:min-h-11` in the shared input recipe); a fine pointer keeps the compact box (32px, 40px). `lg` is already taller and `xs` stays the dense step. Every field built on that recipe — the select, combobox and tag triggers, the number, email, date and the other text fields — takes the same floor.

## Touch

Under a coarse pointer (a finger) at one viewport size, against a fine one (a mouse):

| Element                        | Touch change                                                                                      | Kind           |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | -------------- |
| field box, sizes `sm` and `md` | 32px / 40px → at least 44px tall, text centred                                                    | visible height |
| field text, every size         | 14px / 12px → 16px (`pointer-coarse:text-base`), so iOS never zooms the page into a focused field | text size      |

- The field is an `<input>`, which draws no pseudo-element, so it takes a visible touch height in place of a hit area.
- Every field built on the shared input recipe (`InputStyles`) inherits both changes.

## Props

| Prop           | Type          | Required | Default     | Meaning                                                                                                                                                    |
| -------------- | ------------- | -------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`         | `InputSize`   | no       | —           | The control size.                                                                                                                                          |
| `border`       | `InputBorder` | no       | —           | The border weight.                                                                                                                                         |
| `ring`         | `InputRing`   | no       | —           | The focus-ring weight.                                                                                                                                     |
| `modelValue`   | `string`      | no       | —           | The value, controlled. The `v-model` binding target.                                                                                                       |
| `defaultValue` | `string`      | no       | —           | The initial value when uncontrolled.                                                                                                                       |
| `id`           | `string`      | no       | —           | The control's id. Auto-filled from `Field` context when omitted.                                                                                           |
| `isDisabled`   | `boolean`     | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                                                                    |
| `isRequired`   | `boolean`     | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.                                                                                    |
| `isReadOnly`   | `boolean`     | no       | `undefined` | Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`.                                                                    |
| `isInvalid`    | `boolean`     | no       | `undefined` | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`.                                                      |
| `isSkeleton`   | `boolean`     | no       | `undefined` | Keeps height, radius and border width as the placeholder, masks value and placeholder text, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                               | Meaning                                                 |
| ------------------- | --------------------------------------- | ------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: string];` | Fires when the typed text changes — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [EditingBehavior.dom.test.ts](../../../../tests/unit/presentation/forms/EditingBehavior.dom.test.ts), [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts), [InputInteraction.dom.test.ts](../../../../tests/unit/presentation/forms/InputInteraction.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

Native input attributes and event listeners (including `name`, `form`, `autocomplete`, `onBlur`, `onInput` and keyboard/composition/clipboard events) are represented in the public props type. They remain fallthrough attrs at runtime. Canonical model value, visual size, fixed native type and declared Temporal bounds retain component ownership. Autocomplete accepts its native extensible token string.

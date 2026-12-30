# SwitchInput

Renders a bare switch for a setting that takes effect at once; use [SwitchField](../switchField/SwitchField.spec.md) where it needs a label beside it.

Source: [SwitchInput.vue](SwitchInput.vue).

Public import: `import { SwitchInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- A read-only switch stays focusable, refuses clicks and keys, carries `aria-readonly` and takes the read-only look: a muted, ringed track with a muted fill while on.
- The thumb travels to the inline end while on, so the switch mirrors right to left.
- State, reset and locks come from [useCheckedInput](../UseCheckedInput.spec.md).
- Under a coarse pointer the native input behind the track grows to an invisible 44 x 44px square centred on it, so the tap area reaches 44 x 44px while the drawn track keeps its size; a fine pointer keeps the input on the track.

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeChoiceAttributes` -- what the native `<input>` submits and
takes, such as `name`, `value` and `form`, with the [element set](../NativeElementAttributes.spec.md). `type`, `checked`, `disabled` and `required`
are not among them: their props are the way in.

| Prop           | Type          | Required | Default     | Meaning                                                                                                                                              |
| -------------- | ------------- | -------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`         | `ControlSize` | no       | `'md'`      | The track size: `sm`, `md` or `lg`.                                                                                                                  |
| `modelValue`   | `boolean`     | no       | `undefined` | The checked state, controlled. The `v-model` binding target.                                                                                         |
| `defaultValue` | `boolean`     | no       | `undefined` | The initial checked state when uncontrolled.                                                                                                         |
| `id`           | `string`      | no       | —           | The control's id. Auto-filled from `FormControl` context when omitted.                                                                               |
| `isDisabled`   | `boolean`     | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                                                              |
| `isReadOnly`   | `boolean`     | no       | `undefined` | Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`.                                                             |
| `isRequired`   | `boolean`     | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.                                                                              |
| `isSkeleton`   | `boolean`     | no       | `undefined` | Keeps the track's pill and size as the placeholder, hides the thumb and checked fill, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                                  | Meaning                                                    |
| ------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [checked: boolean];` | Fires when the user flips the switch — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`: the native `<input>`; `null` before mount.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [Forms.contract.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.contract.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Read-only: [ChoiceProps.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceProps.dom.test.ts) and [ChoiceInputs.browser.test.ts](../../../../tests/unit/presentation/forms/ChoiceInputs.browser.test.ts) (the drawn look).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

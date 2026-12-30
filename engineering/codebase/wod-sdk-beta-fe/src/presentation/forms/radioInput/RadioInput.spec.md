# RadioInput

Renders a bare radio; use a [RadioGroup](../radioGroup/RadioGroup.spec.md) of `RadioField` or `ChoiceCard` items for a question with labelled answers.

Source: [RadioInput.vue](RadioInput.vue).

Public import: `import { RadioInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Radios sharing a `name` in one form are exclusive, and the browser moves the arrow keys between them, mirrored right to left. A radio reports its own picks only; one that a sibling's pick clears follows silently, and goes back to its model when that pick is declined.
- State, reset and locks come from [useCheckedInput](../UseCheckedInput.spec.md).
- Under a coarse pointer the native input behind the dot grows to an invisible 44 x 44px square centred on it, so the tap area reaches 44 x 44px while the drawn circle keeps its size; a fine pointer keeps the input on the circle.

## Props

Inherited contracts: `extends /* @vue-ignore */ NativeChoiceAttributes` -- what the native `<input>` submits and
takes, such as `name`, `value` and `form`, with the [element set](../NativeElementAttributes.spec.md). `type`, `checked`, `disabled` and `required`
are not among them: their props are the way in.

| Prop           | Type          | Required | Default     | Meaning                                                                                                                                    |
| -------------- | ------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `size`         | `ControlSize` | no       | `'md'`      | The circle size: `sm`, `md` or `lg`.                                                                                                       |
| `modelValue`   | `boolean`     | no       | `undefined` | The checked state, controlled. The `v-model` binding target.                                                                               |
| `defaultValue` | `boolean`     | no       | `undefined` | The initial checked state when uncontrolled.                                                                                               |
| `id`           | `string`      | no       | —           | The control's id. Auto-filled from `FormControl` context when omitted.                                                                     |
| `isDisabled`   | `boolean`     | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.                                                                    |
| `isReadOnly`   | `boolean`     | no       | `undefined` | Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`.                                                   |
| `isRequired`   | `boolean`     | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.                                                                    |
| `isSkeleton`   | `boolean`     | no       | `undefined` | Keeps the circle's size and border width as the placeholder, hides the dot, sets `inert`. Defaults to the nearest `DataRegion` first load. |

## Emits

| Event               | Signature                                  | Meaning                                                    |
| ------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [checked: boolean];` | Fires when the user picks this radio — the `v-model` half. |

## Slots

None declared.

## Exposed handle

`{ el }`: the native `<input>`; `null` before mount.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [ControlledToggles.dom.test.ts](../../../../tests/unit/presentation/forms/ControlledToggles.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

A radio's role has no `aria-readonly` and a native radio has no `readonly`: a read-only radio stays focusable, ignores clicks and keys, takes the muted circle and a default cursor, and is described as "Read only" (`data-readonly` carries the styling). The hint is hidden from assistive technology itself, so a `<label>` around the radio does not read it as part of the name.

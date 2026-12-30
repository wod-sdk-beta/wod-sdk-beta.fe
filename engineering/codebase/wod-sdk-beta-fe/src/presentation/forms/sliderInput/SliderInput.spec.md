# SliderInput

Renders one draggable thumb on a horizontal track, as a cross-browser-styled native range input.

Source: [SliderInput.vue](SliderInput.vue).

Public import: `import { SliderInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Native form reset requests the original seed through the state owner and restores the resulting DOM representation; a cancelled reset changes nothing.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- An owner that declines a move gets its value back on the thumb, during the drag too.
- The payload is a `number`, read with `valueAsNumber`; the uncontrolled default is `defaultValue` else `min`.

## Props

| Prop           | Type          | Required | Default     | Meaning                                                                        |
| -------------- | ------------- | -------- | ----------- | ------------------------------------------------------------------------------ |
| `size`         | `ControlSize` | no       | `'md'`      | The track scale.                                                               |
| `modelValue`   | `number`      | no       | —           | The value, controlled. The `v-model` binding target.                           |
| `defaultValue` | `number`      | no       | `min`       | The initial value when uncontrolled.                                           |
| `min`          | `number`      | no       | `0`         | The lower bound.                                                               |
| `max`          | `number`      | no       | `100`       | The upper bound.                                                               |
| `step`         | `number`      | no       | `1`         | The distance between two values the thumb may rest on.                         |
| `id`           | `string`      | no       | —           | The control's id. Auto-filled from the surrounding field when omitted.         |
| `isDisabled`   | `boolean`     | no       | `undefined` | The disabled state. Falls back to the surrounding field's `isDisabled`.        |
| `isReadOnly`   | `boolean`     | no       | `undefined` | Keeps the value and refuses changes. Falls back to the surrounding field's.    |
| `isRequired`   | `boolean`     | no       | `undefined` | The required state. Falls back to the surrounding field's `isRequired`.        |

## Emits

| Event               | Signature                               | Meaning                                                                                  |
| ------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `update:modelValue` | `'update:modelValue': [value: number];` | Fires when the reader drags the thumb or arrows it along the track — the `v-model` half. |

## Slots

None declared.

## Read-only

The native input has no `readonly`, so a read-only slider refuses the pointer and the keys that move a thumb (arrows, Home, End, Page keys); every other key, Tab included, stays with the browser. It takes a default cursor, a muted thumb border and a 1px neutral focus ring.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Payload: [ChoiceValue.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceValue.dom.test.ts) (`SliderInput emits a number`) and the type fixture [ChoiceContract.vue](../../../../tests/types/ChoiceContract.vue).
- Behaviour: [SliderInput.dom.test.ts](../../../../tests/unit/presentation/forms/SliderInput.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Editing guarantees

Field disabled/read-only state is checked at mutation boundaries, including synthetic events. Read-only prevents edits without discarding the current value. Where a named hidden mirror is provided, it forwards `form`, omits disabled values and retains read-only values. Localizable default labels follow LocaleProvider while explicit caller text takes precedence.

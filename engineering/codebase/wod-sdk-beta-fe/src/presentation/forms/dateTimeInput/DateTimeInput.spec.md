# DateTimeInput

Renders a typed `YYYY-MM-DD HH:MM` field, a wall clock without a zone, with a calendar and time columns on its button.

Source: [DateTimeInput.vue](DateTimeInput.vue).

Public import: `import { DateTimeInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The draft, the popover button and the native path are [TypedPopoverInput](../TypedPopoverInput.spec.md) and [UseDraftValue](../UseDraftValue.spec.md). `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- A native form reset asks the value's owner for its default and drops an unfinished draft with its invalid mark; a commit the owner declines puts the owner's text back.
- Read-only and disabled block typing, the native picker and the panel. The field's helper and error and a caller's `aria-describedby` are all announced.
- The calendar's rows start on `weekStartsOn`, else on the locale's first day ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)); the native panel keeps the browser's.
- Native input attributes and listeners (`name`, `form`, `autocomplete`, `onBlur`, `onInput`, keyboard, composition and clipboard events) are typed on the props and fall through to the input; `class` sizes the box.
- A blur or Enter commits the typed text: unchanged text, or a date and time equal to the model, emits nothing, so a value with seconds survives a tab through the field. Text that does not parse, or is outside `min` and `max`, stays in the field over the value held, sets `aria-invalid` and emits `invalid` once; the next text that is a date and time in range or is empty clears the mark.
- A native field commits each date and time it can read and leaves the value alone while it is half typed. Left cleared, it holds `null`. Left unreadable, such as the 31st of February, it goes by the same rule, and `invalid` gets an empty text, since the browser tells none; bounds are the browser's to check.
- A field that shows refused text holds its form back: a native form shows "Enter a valid date and time", and a bound `Field` shows it as the field's error. A plain form with `novalidate` sends the held value.
- A space, a `T` or a bare date (its midnight) parses. A value with seconds shows as `YYYY-MM-DD HH:MM:SS`.
- The panel edits the picked day, else today within the bounds. A new day keeps the time and is pulled inside its valid window; the panel stays open for the other half. A minute step is a whole number from 1 to 60; anything else counts as 5. The native step is the same interval in seconds. The picked and the bounding minutes stay selectable off the step.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `size` | `InputSize` | no | — | The control size. |
| `border` | `InputBorder` | no | — | The border weight. |
| `ring` | `InputRing` | no | — | The focus-ring weight. |
| `modelValue` | `Temporal.PlainDateTime \| null` | no | — | The value, controlled; `null` is the cleared state. |
| `defaultValue` | `Temporal.PlainDateTime \| null` | no | — | The initial value when uncontrolled. |
| `min` / `max` | `Temporal.PlainDateTime \| null` | no | — | The inclusive wall-clock bounds. |
| `weekStartsOn` | `Weekday` | no | the locale's | The first weekday of the calendar's rows, any of the seven. |
| `isNative` | `boolean` | no | `false` | Renders a bare `<input type="datetime-local">`: the browser's own panel, which cannot be themed. |
| `minuteStep` | `number` | no | `5` | The minute interval of the columns and the native step. |
| `placeholder` | `string` | no | `'YYYY-MM-DD HH:MM'` | The empty-state text. |
| `name` | `string` | no | — | A hidden input submits the ISO value under it, empty with none picked. |
| `id` | `string` | no | Field id | The control's id. |
| `isDisabled` | `boolean` | no | Field state | Blocks interaction. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the value but blocks changes. |
| `isRequired` | `boolean` | no | Field state | The required state. |
| `isInvalid` | `boolean` | no | Field state | Draws the invalid surface. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[value: Temporal.PlainDateTime \| null]` | Fires when the reader types or picks a date and time. |
| `invalid` | `[draft: string]` | Fires on commit when the typed text is not a date and time in range. The model keeps the last value the field committed. A native field hands over an empty text. |

## Slots

None declared.

## Exposed handle

`{ el }` — the rendered `<input>`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Unreadable text: [UnreadableInput.browser.test.ts](../../../../tests/unit/presentation/forms/UnreadableInput.browser.test.ts).
- Focused tests: [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).

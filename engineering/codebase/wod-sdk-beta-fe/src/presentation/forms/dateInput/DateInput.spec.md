# DateInput

Renders a typed `YYYY-MM-DD` field with a `CalendarPicker` popover on the trailing button.

Source: [DateInput.vue](DateInput.vue).

Public import: `import { DateInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The draft, the popover button and the native path are [TypedPopoverInput](../TypedPopoverInput.spec.md) and [UseDraftValue](../UseDraftValue.spec.md). `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper.
- A native form reset asks the value's owner for its default and drops an unfinished draft with its invalid mark; a commit the owner declines puts the owner's text back.
- Read-only and disabled block typing, the native picker and the panel. The field's helper and error and a caller's `aria-describedby` are all announced.
- The calendar's rows start on `weekStartsOn`, else on the locale's first day ([WeekStart](../../../foundation/datetime/WeekStart.spec.md)); the native panel keeps the browser's.
- Native input attributes and listeners (`name`, `form`, `autocomplete`, `onBlur`, `onInput`, keyboard, composition and clipboard events) are typed on the props and fall through to the input; `class` sizes the box.
- A blur or Enter commits the typed text: unchanged text, or a date equal to the model, emits nothing. Text that is not a date, or is outside `min` and `max`, stays in the field, sets `aria-invalid` and emits `invalid`; editing clears the mark. Typed text is ISO; locale spellings are not parsed.
- The calendar closes on a pick, the day already picked included, which emits nothing, and when the field becomes disabled or read-only.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `size` | `InputSize` | no | — | The control size. |
| `border` | `InputBorder` | no | — | The border weight. |
| `ring` | `InputRing` | no | — | The focus-ring weight. |
| `modelValue` | `Temporal.PlainDate \| null` | no | — | The value, controlled; `null` is the cleared state. |
| `defaultValue` | `Temporal.PlainDate \| null` | no | — | The initial value when uncontrolled. |
| `min` / `max` | `Temporal.PlainDate \| null` | no | — | The inclusive bounds. |
| `weekStartsOn` | `Weekday` | no | the locale's | The first weekday of the calendar's rows, any of the seven. |
| `isNative` | `boolean` | no | `false` | Renders a bare `<input type="date">`: the browser's own panel, which cannot be themed. |
| `placeholder` | `string` | no | `'YYYY-MM-DD'` | The empty-state text. |
| `id` | `string` | no | Field id | The control's id. |
| `isDisabled` | `boolean` | no | Field state | Blocks interaction. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the value but blocks changes. |
| `isRequired` | `boolean` | no | Field state | The required state. |
| `isInvalid` | `boolean` | no | Field state | Draws the invalid surface. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[value: Temporal.PlainDate \| null]` | Fires when the reader types a date or picks one in the calendar. |
| `invalid` | `[draft: string]` | Fires on commit when the typed text is not a date in range. |

## Slots

None declared.

## Exposed handle

`{ el }` — the rendered `<input>`.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts), for render and SSR compatibility.
- Focused tests: [DateTimeControls.dom.test.ts](../../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts), [DateControlWiring.dom.test.ts](../../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts), [WeekStartsOn.dom.test.ts](../../../../tests/unit/presentation/forms/WeekStartsOn.dom.test.ts).
